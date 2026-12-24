from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import require_admin
from app.db.database import get_db
from app.models.audit_log import AuditLog
from app.models.user import User

router = APIRouter(tags=["Audit"])


@router.get("/audit")
def audit(admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    logs = db.scalars(
        select(AuditLog)
        .where(AuditLog.company_id == admin.company_id)
        .order_by(AuditLog.id.desc())
        .limit(50)
    ).all()
    return [
        {"user_id": l.user_id, "action": l.action, "detail": l.detail,
         "document_ids": l.document_ids, "time": l.created_at}
        for l in logs
    ]