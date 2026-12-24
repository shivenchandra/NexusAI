from datetime import datetime, timedelta, timezone

from sqlalchemy import or_

from app.models.document import Document


def access_scope_for(user) -> str:
    """Return the role-scoped cache key for the given user."""
    return (user.role or "member").strip().lower()


def normalize_allowed_roles(raw: str) -> str:
    """Store comma-separated role names wrapped in commas for exact token matching."""
    roles = sorted({r.strip().lower() for r in raw.split(",") if r.strip()})
    return f",{','.join(roles)}," if roles else ""


def visible_to(user):
    """Return SQLAlchemy filter clauses enforcing company and role-based document access."""
    rules = [Document.company_id == user.company_id]
    role = access_scope_for(user)
    if role != "admin":
        rules.append(
            or_(
                Document.visibility == "all",
                Document.allowed_roles.contains(f",{role},"),
            )
        )
    return rules


def document_filters(user, department: str | None = None, days: int | None = None):
    """Extend visible_to(user) with optional department and recency filters."""
    rules = visible_to(user)
    if department and department.strip().lower() not in ("", "all"):
        rules.append(Document.department == department.strip().lower())
    if days and days > 0:
        cutoff = datetime.now(timezone.utc) - timedelta(days=days)
        rules.append(Document.created_at >= cutoff)
    return rules


def cache_filter_key(department: str | None = None, days: int | None = None) -> str:
    dept = (department or "all").strip().lower() or "all"
    d = int(days) if days and days > 0 else 0
    return f"{dept}:{d}"
