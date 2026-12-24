from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import require_admin
from app.db.database import get_db
from app.models.semantic_cache import SemanticCache
from app.models.user import User
from app.services.semantic_cache import invalidate_company_cache

router = APIRouter(prefix="/cache", tags=["Cache"])


@router.get("/stats")
def cache_stats(admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    """Return semantic cache statistics and entries for the admin's company."""
    entries = db.scalars(
        select(SemanticCache)
        .where(SemanticCache.company_id == admin.company_id)
        .order_by(SemanticCache.id.desc())
        .limit(50)
    ).all()
    return {
        "entries": len(entries),
        "total_hits": sum(e.hit_count for e in entries),
        "items": [
            {
                "id": e.id,
                "question": e.question,
                "access_scope": e.access_scope,
                "top_k": e.top_k,
                "hit_count": e.hit_count,
                "created_at": e.created_at,
                "last_hit_at": e.last_hit_at,
                "expires_at": e.expires_at,
            }
            for e in entries
        ],
    }


@router.delete("")
def clear_cache(admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    """Clear all semantic cache entries for the admin's company."""
    cleared = invalidate_company_cache(db, admin.company_id)
    db.commit()
    return {"cleared": cleared}
