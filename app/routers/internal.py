import asyncio
import logging
from datetime import datetime, timezone, timedelta
from fastapi import APIRouter, Depends, Header, HTTPException, Request
import httpx
from sqlalchemy.orm import Session

from app.database import get_db, SessionLocal
from app.config import settings
from app.models import Site, Check, Incident, User
from app.checker import check_many, check_site
from app.health_score import compute_health
from app.alerts import (
    alert_down,
    alert_recovery,
    alert_ssl_expiry,
    send_telegram,
    TELEGRAM_API,
)
from app.ai_explainer import explain_failure
from app.security import verify_telegram_link_token

router = APIRouter(prefix="/internal", tags=["internal"])
logger = logging.getLogger(__name__)


def _auth(key: str | None):
    if key != settings.internal_api_key:
        raise HTTPException(403, "Forbidden")


def _norm(u: str) -> str:
    return u.rstrip("/")


@router.post("/run-checks")
async def run_checks(x_internal_key: str | None = Header(None)):
    _auth(x_internal_key)
    db: Session = SessionLocal()
    try:
        sites = db.query(Site).filter(Site.is_active == True).all()
        if not sites:
            return {"checked": 0}
        urls = [s.url for s in sites]
        results = await check_many(urls)
        by_url = {_norm(r["url"]): r for r in results}

        checked = 0
        for site in sites:
            try:
                r = by_url.get(_norm(site.url))
                if not r:
                    logger.warning("No check result for site %s (%s)", site.id, site.url)
                    continue

                score, grade = compute_health(r)
                tls_days_left = r["tls_days_left"]
                if not isinstance(tls_days_left, int):
                    tls_days_left = None

                chk = Check(
                    site_id=site.id,
                    up=r["up"],
                    status_code=r["status"],
                    response_ms=r["ms"],
                    tls_days_left=tls_days_left,
                    error=r["error"],
                    health_grade=grade,
                    health_score=score,
                )
                db.add(chk)

                prev = site.last_state
                new = r["state"]
                user = db.get(User, site.user_id)
                chat = user.telegram_chat_id if user else None

                # state transitions
                if prev != "down" and new == "down":
                    inc = Incident(
                        site_id=site.id,
                        reason=f"{r['status']} {r['error'] or ''}".strip(),
                    )
                    db.add(inc)
                    db.flush()
                    ai_text = await explain_failure(
                        site.url,
                        r["status"],
                        r["error"],
                        r["ms"],
                        r["tls_days_left"],
                    )
                    inc.ai_explanation = ai_text
                    try:
                        await alert_down(
                            site.name,
                            site.url,
                            r["status"],
                            r["error"],
                            ai_text,
                            site.id,
                            chat,
                        )
                    except Exception:
                        logger.exception(
                            "Failed to send down alert for site %s", site.id
                        )

                elif prev == "down" and new != "down":
                    inc = (
                        db.query(Incident)
                        .filter(
                            Incident.site_id == site.id,
                            Incident.ended_at == None,
                        )
                        .order_by(Incident.started_at.desc())
                        .first()
                    )
                    if inc:
                        inc.ended_at = datetime.utcnow()
                        mins = int(
                            (inc.ended_at - inc.started_at).total_seconds() / 60
                        )
                        try:
                            await alert_recovery(
                                site.name, site.url, max(mins, 0), chat
                            )
                        except Exception:
                            logger.exception(
                                "Failed to send recovery alert for site %s", site.id
                            )

                # SSL expiry warning
                if (
                    isinstance(r["tls_days_left"], int)
                    and 0 < r["tls_days_left"] <= 7
                ):
                    try:
                        await alert_ssl_expiry(
                            site.name, site.url, r["tls_days_left"], chat
                        )
                    except Exception:
                        logger.exception(
                            "Failed to send SSL alert for site %s", site.id
                        )

                site.last_state = new
                checked += 1

            except Exception:
                logger.exception(
                    "Error processing site %s (%s)", site.id, site.url
                )
                db.rollback()
                continue

        db.commit()
        return {"checked": checked}
    finally:
        db.close()


@router.get("/telegram-status")
def telegram_status():
    if not settings.telegram_bot_token:
        return {"configured": False, "reason": "TELEGRAM_BOT_TOKEN is missing"}
    if not settings.app_base_url or "localhost" in settings.app_base_url:
        return {
            "configured": True,
            "reason": "APP_BASE_URL is not a public HTTPS URL",
        }
    return {"configured": True, "reason": "Telegram settings are present"}


@router.post("/telegram-webhook")
async def telegram_webhook(request: Request, db: Session = Depends(get_db)):
    data = await request.json()
    message = data.get("message")
    if message:
        chat_id = str(message["chat"]["id"])
        text = (message.get("text") or "").strip()
        if text.startswith("/start"):
            parts = text.split(maxsplit=1)
            if len(parts) == 2:
                try:
                    user_id = verify_telegram_link_token(parts[1])
                    user = db.get(User, user_id)
                    if not user:
                        raise ValueError("User not found")
                    user.telegram_chat_id = chat_id
                    db.commit()
                    await send_telegram(
                        "✅ Nirbhoy is connected. You'll receive site alerts here.",
                        chat_id,
                    )
                    return {"ok": True}
                except ValueError:
                    await send_telegram(
                        "This Telegram connection link is invalid or expired. "
                        "Generate a new link from Nirbhoy.",
                        chat_id,
                    )
                    return {"ok": True}
            await send_telegram(
                "Open the Telegram connection link from your Nirbhoy Alert Settings.",
                chat_id,
            )
            return {"ok": True}

    cb = data.get("callback_query")
    if not cb:
        return {"ok": True}

    cb_id = cb["id"]
    chat_id = cb["message"]["chat"]["id"]
    action, site_id = cb["data"].split(":")
    site = db.get(Site, int(site_id))
    if not site:
        await send_telegram("Site not found", str(chat_id))
        return {"ok": True}

    if action == "recheck":
        async with httpx.AsyncClient() as c:
            r = await check_site(site.url, c)
        await send_telegram(
            f"🔄 Recheck: {site.name}\nState: {r['state']}\n"
            f"Status: {r['status']} | {r['ms']} ms",
            str(chat_id),
        )
    elif action == "report":
        inc = (
            db.query(Incident)
            .filter(Incident.site_id == site.id)
            .order_by(Incident.started_at.desc())
            .first()
        )
        if inc:
            text = (
                f"📋 <b>Incident Report</b> — {site.name}\n"
                f"Started: {inc.started_at}\nEnded: {inc.ended_at or 'Ongoing'}\n"
                f"Reason: {inc.reason}\n\n🤖 {inc.ai_explanation or 'No AI analysis'}"
            )
        else:
            text = "No incidents recorded."
        await send_telegram(text, str(chat_id))

    async with httpx.AsyncClient() as c:
        await c.post(
            TELEGRAM_API.format(
                token=settings.telegram_bot_token,
                method="answerCallbackQuery",
            ),
            json={"callback_query_id": cb_id},
        )
    return {"ok": True}