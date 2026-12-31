import asyncio
from datetime import datetime, timezone, timedelta
from fastapi import APIRouter, Depends, Header, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db, SessionLocal
from app.config import settings
from app.models import Site, Check, Incident, User
from app.checker import check_many
from app.health_score import compute_health
from app.alerts import alert_down, alert_recovery, alert_ssl_expiry
from app.ai_explainer import explain_failure

router = APIRouter(prefix="/internal", tags=["internal"])

def _auth(key: str | None):
    if key != settings.internal_api_key:
        raise HTTPException(403, "Forbidden")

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
        by_url = {r["url"]: r for r in results}

        for site in sites:
            r = by_url.get(site.url)
            if not r:
                continue
            score, grade = compute_health(r)
            chk = Check(
                site_id=site.id, up=r["up"], status_code=r["status"],
                response_ms=r["ms"], tls_days_left=r["tls_days_left"],
                error=r["error"], health_grade=grade, health_score=score,
            )
            db.add(chk)

            prev = site.last_state
            new = r["state"]
            user = db.get(User, site.user_id)
            chat = user.telegram_chat_id if user else None

            # state transitions
            if prev != "down" and new == "down":
                # open incident
                inc = Incident(site_id=site.id,
                               reason=f"{r['status']} {r['error'] or ''}".strip())
                db.add(inc); db.flush()
                ai_text = await explain_failure(
                    site.url, r["status"], r["error"], r["ms"], r["tls_days_left"]
                )
                inc.ai_explanation = ai_text
                await alert_down(site.name, site.url, r["status"],
                                 r["error"], ai_text, site.id, chat)
            elif prev == "down" and new != "down":
                # close latest open incident
                inc = (db.query(Incident)
                       .filter(Incident.site_id == site.id,
                               Incident.ended_at == None)
                       .order_by(Incident.started_at.desc()).first())
                if inc:
                    inc.ended_at = datetime.utcnow()
                    mins = int((inc.ended_at - inc.started_at).total_seconds() / 60)
                    await alert_recovery(site.name, site.url, max(mins, 0), chat)

            # SSL expiry warning (once per day-ish — simple check)
            if isinstance(r["tls_days_left"], int) and 0 < r["tls_days_left"] <= 7:
                # TODO: dedup via incident table or cache; simple version sends each run
                await alert_ssl_expiry(site.name, site.url, r["tls_days_left"], chat)

            site.last_state = new

        db.commit()
        return {"checked": len(sites)}
    finally:
        db.close()