from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.db.database import engine, get_db, Base
from app.models.document import Document
from app.models.document_chunk import DocumentChunk
from app.api.documents import router as documents_router
from app.api.search import router as search_router
from app.api.ask import router as ask_router
from app.api.auth import router as auth_router
from app.api.audit import router as audit_router
from app.api.cache import router as cache_router
from app.api.roles import router as roles_router

Base.metadata.create_all(bind=engine)

with engine.begin() as conn:
    conn.execute(text("ALTER TABLE documents ADD COLUMN IF NOT EXISTS department VARCHAR(50) NOT NULL DEFAULT 'general'"))
    conn.execute(text("ALTER TABLE documents ADD COLUMN IF NOT EXISTS allowed_roles VARCHAR(255) NOT NULL DEFAULT ''"))
    conn.execute(text("ALTER TABLE semantic_cache ADD COLUMN IF NOT EXISTS filter_key VARCHAR(80) NOT NULL DEFAULT 'all:0'"))

app = FastAPI(
    title="NexusAI",
    description="Enterprise Knowledge Intelligence Platform",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_origin_regex=r"https://.*\.vercel\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(documents_router)

app.include_router(search_router)

app.include_router(ask_router)

app.include_router(auth_router)

app.include_router(audit_router)

app.include_router(cache_router)

app.include_router(roles_router)

@app.get("/")
def home():
    return {"message": "Welcome to NexusAI", "status": "running"}


@app.get("/health")
def health(db: Session = Depends(get_db)):
    try:
        db.execute(text("SELECT 1"))
        return {"status": "healthy", "database": "connected"}
    except Exception:
        raise HTTPException(503, "Database unavailable")