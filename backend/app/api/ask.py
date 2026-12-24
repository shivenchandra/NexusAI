from fastapi import APIRouter, Depends, HTTPException
from google import genai
from google.genai import types
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import llm_settings
from app.core.security import get_current_user
from app.db.database import get_db
from app.models.audit_log import add_log
from app.models.document import Document
from app.models.document_chunk import DocumentChunk
from app.models.user import User
from app.services.access import visible_to
from app.services.embedder import embed_query

router = APIRouter(tags=["Ask"])

SYSTEM_PROMPT = (
    "You answer questions using ONLY the numbered context passages provided. "
    "Cite the passages you used like [1] or [2] right after each claim. "
    "If the context does not contain the answer, say you could not find it "
    "in the uploaded documents. Do not use outside knowledge."
)


class AskRequest(BaseModel):
    question: str
    top_k: int = 4


@router.post("/ask")
def ask(req: AskRequest, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    if not llm_settings.GEMINI_API_KEY:
        raise HTTPException(503, "GEMINI_API_KEY is not set in .env")

    distance = DocumentChunk.embedding.cosine_distance(embed_query(req.question))

    rows = db.execute(
        select(DocumentChunk, Document.filename, distance.label("distance"))
        .join(Document, Document.id == DocumentChunk.document_id)
        .where(DocumentChunk.embedding.is_not(None), *visible_to(user))
        .order_by(distance)
        .limit(req.top_k)
    ).all()

    if not rows:
        add_log(db, user, "ask", req.question, [])
        db.commit()
        return {"answer": "No documents are available to you yet.", "sources": []}

    context = "\n\n".join(
        f"[{i}] ({filename}, chunk {chunk.chunk_index})\n{chunk.content}"
        for i, (chunk, filename, _) in enumerate(rows, start=1)
    )

    try:
        client = genai.Client(api_key=llm_settings.GEMINI_API_KEY)
        response = client.models.generate_content(
            model=llm_settings.GEMINI_MODEL,
            contents=f"Context:\n{context}\n\nQuestion: {req.question}",
            config=types.GenerateContentConfig(
                system_instruction=SYSTEM_PROMPT,
                temperature=0.1,
            ),
        )
        answer = response.text
    except Exception as e:
        raise HTTPException(502, f"LLM call failed: {e}")

    sources = [
        {
            "ref": i,
            "document_id": chunk.document_id,
            "filename": filename,
            "chunk_index": chunk.chunk_index,
            "score": round(1 - dist, 4),
            "snippet": chunk.content[:200],
        }
        for i, (chunk, filename, dist) in enumerate(rows, start=1)
    ]

    add_log(db, user, "ask", req.question, [s["document_id"] for s in sources])
    db.commit()

    return {"answer": answer, "sources": sources}