from pathlib import Path
from uuid import uuid4
from fastapi import APIRouter, UploadFile, File, Form, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import get_current_user, require_admin
from app.db.database import get_db
from app.models.audit_log import add_log
from app.models.document import Document
from app.models.document_chunk import DocumentChunk
from app.models.user import User

from app.services.access import normalize_allowed_roles, visible_to

from app.services.document_processor import (
    extract_text,
    clean_text,
    chunk_text
)
from app.services.embedder import embed_texts
from app.services.semantic_cache import invalidate_company_cache

router = APIRouter(prefix="/documents", tags=["Documents"])

UPLOAD_DIR = Path("uploads")
UPLOAD_DIR.mkdir(exist_ok=True)


@router.get("")
def list_documents(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    docs = db.scalars(
        select(Document)
        .where(*visible_to(user))
        .order_by(Document.id.desc())
    ).all()
    return [
        {
            "id": d.id,
            "filename": d.filename,
            "status": d.status,
            "visibility": d.visibility,
            "department": d.department,
            "allowed_roles": [r for r in d.allowed_roles.split(",") if r],
            "created_at": d.created_at,
        }
        for d in docs
    ]


@router.post("/upload")
async def upload_document(
    file: UploadFile = File(...),
    visibility: str = Form("all"),
    department: str = Form("general"),
    allowed_roles: str = Form(""),
    user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    if visibility not in ("all", "admin", "role"):
        raise HTTPException(422, "visibility must be 'all', 'admin', or 'role'")

    normalized_roles = normalize_allowed_roles(allowed_roles) if visibility == "role" else ""
    if visibility == "role" and not normalized_roles:
        raise HTTPException(422, "allowed_roles is required when visibility is 'role'")

    if not file.filename or Path(file.filename).suffix.lower() != ".pdf":
        raise HTTPException(400, "Only PDF files are supported")

    file_bytes = await file.read()

    if not file_bytes:
        raise HTTPException(400, "Empty PDF file")

    if len(file_bytes) > 10 * 1024 * 1024:
        raise HTTPException(413, "File exceeds 10 MB limit")

    if not file_bytes.startswith(b"%PDF-"):
        raise HTTPException(400, "Invalid PDF file")

    try:
        extracted = extract_text(file_bytes)
        cleaned = clean_text(extracted)

        if not cleaned:
            raise HTTPException(422, "No extractable text found in PDF")

        chunks = chunk_text(cleaned)
        vectors = embed_texts(chunks)

        file_path = UPLOAD_DIR / f"{uuid4()}.pdf"
        file_path.write_bytes(file_bytes)

        document = Document(
            filename=Path(file.filename).name,
            status="processed",
            company_id=user.company_id,
            visibility=visibility,
            department=department.strip().lower() or "general",
            allowed_roles=normalized_roles,
        )
        db.add(document)
        db.flush()

        for index, content in enumerate(chunks):
            db.add(DocumentChunk(
                document_id=document.id,
                chunk_index=index,
                content=content,
                embedding=vectors[index]
            ))

        add_log(db, user, "upload", document.filename, [document.id])
        invalidate_company_cache(db, user.company_id)
        db.commit()

        return {
            "message": "Document processed successfully",
            "document_id": document.id,
            "filename": document.filename,
            "total_chunks": len(chunks)
        }

    except HTTPException:
        db.rollback()
        raise

    except Exception:
        db.rollback()
        if "file_path" in locals():
            file_path.unlink(missing_ok=True)
        raise HTTPException(500, "Document processing failed")