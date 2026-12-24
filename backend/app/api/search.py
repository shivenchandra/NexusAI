from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import get_current_user
from app.db.database import get_db
from app.models.document import Document
from app.models.document_chunk import DocumentChunk
from app.models.user import User
from app.services.access import visible_to
from app.services.embedder import embed_query

router = APIRouter(tags=["Search"])


class SearchRequest(BaseModel):
    query: str
    top_k: int = 5


@router.post("/search")
def search(req: SearchRequest, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    distance = DocumentChunk.embedding.cosine_distance(embed_query(req.query))

    rows = db.execute(
        select(DocumentChunk, Document.filename, distance.label("distance"))
        .join(Document, Document.id == DocumentChunk.document_id)
        .where(DocumentChunk.embedding.is_not(None), *visible_to(user))
        .order_by(distance)
        .limit(req.top_k)
    ).all()

    return [
        {
            "document_id": chunk.document_id,
            "filename": filename,
            "chunk_index": chunk.chunk_index,
            "score": round(1 - dist, 4),
            "content": chunk.content,
        }
        for chunk, filename, dist in rows
    ]