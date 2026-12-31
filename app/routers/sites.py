import secrets
import logging
import httpx
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import Site, Check, Incident, User
from app.schemas import SiteCreate, SiteOut, CheckOut
from app.security import get_current_user
from app.checker import is_safe_url, check_site
from app.health_score import compute_health
from app.ai_explainer import explain_failure
from app.alerts import alert_down, alert_recovery

router = APIRouter(prefix="/api/v1/sites", tags=["sites"])
logger = logging.getLogger(__name__)

@router.post("", response_model=SiteOut)
async def create_site(body: SiteCreate, db: Session = Depends(get_db),
                      user: User = Depends(get_current_user)):
    if not is_safe_url(str(body.url)):
        raise HTTPException(400, "Unsafe URL")
    slug = secrets.token_urlsafe(8)
    s = Site(user_id=user.id, url=str(body.url), name=body.name,
             slug=slug, check_interval=body.check_interval,
             is_public=body.is_public)
    db.add(s)
    db.flush()

    async with httpx.AsyncClient() as client:
        result = await check_site(str(body.url), client)
    tls_days_left = result["tls_days_left"]
    if not isinstance(tls_days_left, int):
        tls_days_left = None
    score, grade = compute_health(result)
    db.add(Check(
        site_id=s.id,
        up=result["up"],
        status_code=result["status"],
        response_ms=result["ms"],
        tls_days_left=tls_days_left,
        error=result["error"],
        health_grade=grade,
        health_score=score,
    ))
    s.last_state = result["state"]
    if result["state"] == "down":
        try:
            ai_text = await explain_failure(
                s.url,
                result["status"],
                result["error"],
                result["ms"],
                result["tls_days_left"],
            )
            await alert_down(
                s.name,
                s.url,
                result["status"],
                result["error"],
                ai_text,
                s.id,
                user.telegram_chat_id,
            )
        except Exception:
            logger.exception("Failed to send initial down alert for site %s", s.id)
    db.commit()
    db.refresh(s)
    return s

@router.get("", response_model=list[SiteOut])
def list_sites(db: Session = Depends(get_db),
               user: User = Depends(get_current_user)):
    return db.query(Site).filter(Site.user_id == user.id).all()

@router.get("/{site_id}/checks", response_model=list[CheckOut])
def site_checks(site_id: int, limit: int = 50,
                db: Session = Depends(get_db),
                user: User = Depends(get_current_user)):
    s = db.get(Site, site_id)
    if not s or s.user_id != user.id:
        raise HTTPException(404, "Site not found")
    return (db.query(Check).filter(Check.site_id == site_id)
            .order_by(Check.checked_at.desc()).limit(limit).all())

@router.post("/{site_id}/recheck")
async def recheck_site(site_id: int, db: Session = Depends(get_db),
                     user: User = Depends(get_current_user)):
    site = db.get(Site, site_id)
    if not site or site.user_id != user.id:
        raise HTTPException(404, "Site not found")

    async with httpx.AsyncClient() as client:
        result = await check_site(site.url, client)
    tls_days_left = result["tls_days_left"]
    if not isinstance(tls_days_left, int):
        tls_days_left = None
    previous_state = site.last_state
    score, grade = compute_health(result)
    db.add(Check(
        site_id=site.id,
        up=result["up"],
        status_code=result["status"],
        response_ms=result["ms"],
        tls_days_left=tls_days_left,
        error=result["error"],
        health_grade=grade,
        health_score=score,
    ))
    site.last_state = result["state"]
    ai_text = None
    if result["state"] == "down":
        ai_text = await explain_failure(
            site.url,
            result["status"],
            result["error"],
            result["ms"],
            result["tls_days_left"],
        )
    chat = user.telegram_chat_id
    try:
        if previous_state != "down" and result["state"] == "down":
            await alert_down(
                site.name,
                site.url,
                result["status"],
                result["error"],
                ai_text,
                site.id,
                chat,
            )
        elif previous_state == "down" and result["state"] != "down":
            await alert_recovery(site.name, site.url, 0, chat)
    except Exception:
        logger.exception("Failed to send recheck alert for site %s", site.id)
    db.commit()
    return {"state": result["state"], "checked": True}

@router.delete("/{site_id}")
def delete_site(site_id: int, db: Session = Depends(get_db),
                user: User = Depends(get_current_user)):
    s = db.get(Site, site_id)
    if not s or s.user_id != user.id:
        raise HTTPException(404, "Site not found")

    db.query(Check).filter(Check.site_id == site_id).delete(
        synchronize_session=False
    )
    db.query(Incident).filter(Incident.site_id == site_id).delete(
        synchronize_session=False
    )
    db.delete(s)
    db.commit()
    return {"ok": True}