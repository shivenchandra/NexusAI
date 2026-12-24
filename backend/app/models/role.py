from sqlalchemy import Boolean, ForeignKey, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.db.database import Base

DEFAULT_ROLES = [
    {"name": "admin", "can_ask": True, "can_upload": True, "can_manage_users": True, "can_view_audit": True, "can_view_restricted": True},
    {"name": "manager", "can_ask": True, "can_upload": True, "can_manage_users": True, "can_view_audit": True, "can_view_restricted": False},
    {"name": "support", "can_ask": True, "can_upload": False, "can_manage_users": False, "can_view_audit": False, "can_view_restricted": False},
    {"name": "finance", "can_ask": True, "can_upload": True, "can_manage_users": False, "can_view_audit": True, "can_view_restricted": False},
    {"name": "member", "can_ask": True, "can_upload": False, "can_manage_users": False, "can_view_audit": False, "can_view_restricted": False},
]


class Role(Base):
    """Company-scoped role with granular feature permissions."""

    __tablename__ = "roles"
    __table_args__ = (UniqueConstraint("company_id", "name", name="uq_company_role_name"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    company_id: Mapped[int] = mapped_column(ForeignKey("companies.id"), index=True)
    name: Mapped[str] = mapped_column(String(50), nullable=False)
    can_ask: Mapped[bool] = mapped_column(Boolean, default=True)
    can_upload: Mapped[bool] = mapped_column(Boolean, default=False)
    can_manage_users: Mapped[bool] = mapped_column(Boolean, default=False)
    can_view_audit: Mapped[bool] = mapped_column(Boolean, default=False)
    can_view_restricted: Mapped[bool] = mapped_column(Boolean, default=False)
