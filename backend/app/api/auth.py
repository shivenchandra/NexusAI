from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import OAuth2PasswordRequestForm
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import create_token, get_current_user, hash_password, require_admin, verify_password
from app.db.database import get_db
from app.models.audit_log import add_log
from app.models.user import Company, User

router = APIRouter(prefix="/auth", tags=["Auth"])


class NewUser(BaseModel):
    email: str
    password: str = Field(min_length=8, max_length=72)
    role: str = "member"


class Register(BaseModel):
    email: str
    password: str = Field(min_length=8, max_length=72)
    company_name: str


class RoleAssign(BaseModel):
    role: str


def add_user(db: Session, data: NewUser, role: str, company_id: int):
    email = data.email.strip().lower()
    if db.scalar(select(User).where(User.email == email)):
        raise HTTPException(409, "Email already registered")
    db.add(User(email=email, password_hash=hash_password(data.password),
                role=role, company_id=company_id))
    db.commit()
    return {"email": email, "role": role}


@router.post("/register")
def register(data: Register, db: Session = Depends(get_db)):
    if db.scalar(select(Company).where(Company.name == data.company_name)):
        raise HTTPException(409, "Company already exists")
    company = Company(name=data.company_name)
    db.add(company)
    db.flush()
    return add_user(db, data, "admin", company.id)


@router.post("/users")
def add_member(data: NewUser, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    role = (data.role or "member").strip().lower()
    return add_user(db, data, role, admin.company_id)


@router.get("/users")
def list_users(admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    users = db.scalars(
        select(User).where(User.company_id == admin.company_id).order_by(User.id)
    ).all()
    return [{"id": u.id, "email": u.email, "role": u.role} for u in users]


@router.patch("/users/{user_id}")
def update_user_role(
    user_id: int,
    data: RoleAssign,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    target = db.scalar(select(User).where(User.id == user_id, User.company_id == admin.company_id))
    if not target:
        raise HTTPException(404, "User not found")
    if target.id == admin.id and data.role.strip().lower() != "admin":
        raise HTTPException(400, "Cannot demote yourself from admin")

    target.role = data.role.strip().lower()
    add_log(db, admin, "role_change", f"{target.email} -> {target.role}", [])
    db.commit()
    return {"id": target.id, "email": target.email, "role": target.role}


@router.post("/login")
def login(form: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.scalar(select(User).where(User.email == form.username.strip().lower()))
    if not user or not verify_password(form.password, user.password_hash):
        raise HTTPException(401, "Wrong email or password")
    return {"access_token": create_token(user), "token_type": "bearer"}


@router.get("/me")
def me(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    company = db.get(Company, user.company_id)
    return {
        "id": user.id,
        "email": user.email,
        "role": user.role,
        "company_id": user.company_id,
        "company_name": company.name if company else "",
    }