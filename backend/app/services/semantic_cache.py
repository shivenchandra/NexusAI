from datetime import datetime, timedelta, timezone
import json

from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.core.config import llm_settings
from app.models.semantic_cache import SemanticCache
from app.models.user import User
from app.services.access import access_scope_for, cache_filter_key


def find_cached_answer(
    db: Session,
    user: User,
    query_embedding: list[float],
    top_k: int,
    department: str | None = None,
    days: int | None = None,
) -> tuple[SemanticCache, float] | None:
    """Return the best matching non-expired cache entry for the user's tenant and role scope."""
    now = datetime.now(timezone.utc)
    scope = access_scope_for(user)
    fkey = cache_filter_key(department, days)
    distance = SemanticCache.question_embedding.cosine_distance(query_embedding)

    row = db.execute(
        select(SemanticCache, distance.label("distance"))
        .where(
            SemanticCache.company_id == user.company_id,
            SemanticCache.access_scope == scope,
            SemanticCache.filter_key == fkey,
            SemanticCache.top_k == top_k,
            SemanticCache.expires_at > now,
        )
        .order_by(distance)
        .limit(1)
    ).first()

    if not row:
        return None

    entry, dist = row
    similarity = 1.0 - float(dist)
    if similarity < llm_settings.CACHE_SIMILARITY_THRESHOLD:
        return None

    entry.hit_count += 1
    entry.last_hit_at = now
    return entry, round(similarity, 4)


def store_cached_answer(
    db: Session,
    user: User,
    question: str,
    query_embedding: list[float],
    top_k: int,
    answer: str,
    sources: list[dict],
    department: str | None = None,
    days: int | None = None,
) -> None:
    """Persist a new semantic cache entry scoped to the user's company and visibility level."""
    expires_at = datetime.now(timezone.utc) + timedelta(hours=llm_settings.CACHE_TTL_HOURS)
    db.add(
        SemanticCache(
            company_id=user.company_id,
            access_scope=access_scope_for(user),
            filter_key=cache_filter_key(department, days),
            top_k=top_k,
            question=question,
            question_embedding=query_embedding,
            answer=answer,
            sources_json=json.dumps(sources),
            expires_at=expires_at,
        )
    )


def invalidate_company_cache(db: Session, company_id: int) -> int:
    """Delete all cached answers for a company when its document corpus changes."""
    result = db.execute(
        delete(SemanticCache).where(SemanticCache.company_id == company_id)
    )
    return result.rowcount or 0
