from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import Site, Check, Incident

router = APIRouter(prefix="/api/v1/public", tags=["public"])

@router.get("/status/{slug}")
def public_status(slug: str, db: Session = Depends(get_db)):
    site = db.query(Site).filter(Site.slug == slug, Site.is_public == True).first()
    if not site:
        raise HTTPException(404, "Not found")
    recent = (db.query(Check).filter(Check.site_id == site.id)
              .order_by(Check.checked_at.desc()).limit(100).all())
    total = len(recent)
    up = sum(1 for c in recent if c.up)
    uptime_pct = round((up / total) * 100, 2) if total else None
    incidents = (db.query(Incident).filter(Incident.site_id == site.id)
                 .order_by(Incident.started_at.desc()).limit(10).all())
    return {
        "name": site.name, "url": site.url, "state": site.last_state,
        "uptime_pct": uptime_pct,
        "checks": [{"at": c.checked_at, "up": c.up, "ms": c.response_ms,
                    "grade": c.health_grade} for c in recent[:50]],
        "incidents": [{"started": i.started_at, "ended": i.ended_at,
                       "reason": i.reason} for i in incidents],
    }