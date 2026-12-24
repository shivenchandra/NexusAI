from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import require_admin
from app.db.database import get_db
from app.models.role import DEFAULT_ROLES, Role
from app.models.user import User

router = APIRouter(prefix="/roles", tags=["Roles"])


class RoleCreate(BaseModel):
    name: str
    can_ask: bool = True
    can_upload: bool = False
    can_manage_users: bool = False
    can_view_audit: bool = False
    can_view_restricted: bool = False


class RoleUpdate(BaseModel):
    can_ask: bool | None = None
    can_upload: bool | None = None
    can_manage_users: bool | None = None
    can_view_audit: bool | None = None
    can_view_restricted: bool | None = None


def ensure_default_roles(db: Session, company_id: int) -> list[Role]:
    """Seed default roles for a company if none exist yet."""
    existing = db.scalars(
        select(Role).where(Role.company_id == company_id).order_by(Role.id)
    ).all()
    if existing:
        return existing

    created = [Role(company_id=company_id, **spec) for spec in DEFAULT_ROLES]
    db.add_all(created)
    db.commit()
    return db.scalars(select(Role).where(Role.company_id == company_id).order_by(Role.id)).all()


def _serialize_role(role: Role) -> dict:
    return {
        "id": role.id,
        "name": role.name,
        "can_ask": role.can_ask,
        "can_upload": role.can_upload,
        "can_manage_users": role.can_manage_users,
        "can_view_audit": role.can_view_audit,
        "can_view_restricted": role.can_view_restricted,
    }


@router.get("")
def list_roles(admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    roles = ensure_default_roles(db, admin.company_id)
    return [_serialize_role(r) for r in roles]


@router.post("")
def create_role(data: RoleCreate, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    ensure_default_roles(db, admin.company_id)
    name = data.name.strip().lower()
    if not name:
        raise HTTPException(422, "Role name cannot be empty")
    if db.scalar(select(Role).where(Role.company_id == admin.company_id, Role.name == name)):
        raise HTTPException(409, "Role already exists")

    role = Role(
        company_id=admin.company_id,
        name=name,
        can_ask=data.can_ask,
        can_upload=data.can_upload,
        can_manage_users=data.can_manage_users,
        can_view_audit=data.can_view_audit,
        can_view_restricted=data.can_view_restricted,
    )
    db.add(role)
    db.commit()
    db.refresh(role)
    return _serialize_role(role)


@router.patch("/{role_id}")
def update_role(
    role_id: int,
    data: RoleUpdate,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    role = db.scalar(select(Role).where(Role.id == role_id, Role.company_id == admin.company_id))
    if not role:
        raise HTTPException(404, "Role not found")

    for field in ("can_ask", "can_upload", "can_manage_users", "can_view_audit", "can_view_restricted"):
        val = getattr(data, field)
        if val is not None:
            if role.name == "admin" and field == "can_manage_users" and not val:
                raise HTTPException(400, "Cannot remove user management from admin role")
            setattr(role, field, val)

    db.commit()
    db.refresh(role)
    return _serialize_role(role)
