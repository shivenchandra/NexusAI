from datetime import datetime

from pgvector.sqlalchemy import Vector
from sqlalchemy import DateTime, ForeignKey, Integer, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column

from app.db.database import Base


class SemanticCache(Base):
    """Stores tenant- and role-scoped cached Q&A responses with query embeddings."""

    __tablename__ = "semantic_cache"

    id: Mapped[int] = mapped_column(primary_key=True)
    company_id: Mapped[int] = mapped_column(ForeignKey("companies.id"), index=True)
    access_scope: Mapped[str] = mapped_column(String(10), index=True)
    filter_key: Mapped[str] = mapped_column(String(80), default="all:0", index=True)
    top_k: Mapped[int] = mapped_column(Integer, default=4)
    question: Mapped[str] = mapped_column(Text, nullable=False)
    question_embedding = mapped_column(Vector(384), nullable=False)
    answer: Mapped[str] = mapped_column(Text, nullable=False)
    sources_json: Mapped[str] = mapped_column(Text, nullable=False)
    hit_count: Mapped[int] = mapped_column(Integer, default=0)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    last_hit_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, index=True)
