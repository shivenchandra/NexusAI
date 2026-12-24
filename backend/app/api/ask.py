import json
import time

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
from app.services.access import document_filters
from app.services.embedder import embed_query
from app.services.semantic_cache import find_cached_answer, store_cached_answer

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
    department: str | None = None
    days: int | None = None


def _generate_answer(prompt: str) -> str:
    """Call Gemini with short exponential backoff on transient capacity/rate errors."""
    client = genai.Client(api_key=llm_settings.GEMINI_API_KEY)
    delays = (1.0, 2.0)

    for attempt in range(len(delays) + 1):
        try:
            response = client.models.generate_content(
                model=llm_settings.GEMINI_MODEL,
                contents=prompt,
                config=types.GenerateContentConfig(
                    system_instruction=SYSTEM_PROMPT,
                    temperature=0.1,
                ),
            )
            return response.text
        except Exception as e:
            msg = str(e).lower()
            is_transient = any(
                token in msg
                for token in ("503", "429", "unavailable", "resource_exhausted", "high demand", "overloaded")
            )
            if not is_transient or attempt == len(delays):
                raise
            time.sleep(delays[attempt])


@router.post("/ask")
def ask(req: AskRequest, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    if not llm_settings.GEMINI_API_KEY:
        raise HTTPException(503, "GEMINI_API_KEY is not set in .env")

    query_embedding = embed_query(req.question)

    cached = find_cached_answer(db, user, query_embedding, req.top_k, req.department, req.days)
    if cached:
        entry, similarity = cached
        sources = json.loads(entry.sources_json)
        add_log(db, user, "ask_cached", req.question, [s["document_id"] for s in sources])
        db.commit()
        return {
            "answer": entry.answer,
            "sources": sources,
            "cached": True,
            "cache_similarity": similarity,
        }

    distance = DocumentChunk.embedding.cosine_distance(query_embedding)

    rows = db.execute(
        select(DocumentChunk, Document.filename, Document.department, distance.label("distance"))
        .join(Document, Document.id == DocumentChunk.document_id)
        .where(DocumentChunk.embedding.is_not(None), *document_filters(user, req.department, req.days))
        .order_by(distance)
        .limit(req.top_k)
    ).all()

    if not rows:
        add_log(db, user, "ask", req.question, [])
        db.commit()
        return {"answer": "No documents are available to you yet.", "sources": [], "cached": False}

    context = "\n\n".join(
        f"[{i}] ({filename}, chunk {chunk.chunk_index})\n{chunk.content}"
        for i, (chunk, filename, _, _) in enumerate(rows, start=1)
    )

    try:
        answer = _generate_answer(f"Context:\n{context}\n\nQuestion: {req.question}")
    except Exception as e:
        raise HTTPException(502, f"LLM call failed: {e}")

    sources = [
        {
            "ref": i,
            "document_id": chunk.document_id,
            "filename": filename,
            "department": dept,
            "chunk_index": chunk.chunk_index,
            "score": round(1 - dist, 4),
            "snippet": chunk.content[:200],
        }
        for i, (chunk, filename, dept, dist) in enumerate(rows, start=1)
    ]

    store_cached_answer(
        db,
        user,
        req.question,
        query_embedding,
        req.top_k,
        answer,
        sources,
        req.department,
        req.days,
    )
    add_log(db, user, "ask", req.question, [s["document_id"] for s in sources])
    db.commit()

    return {"answer": answer, "sources": sources, "cached": False}