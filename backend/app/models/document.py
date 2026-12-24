
from sqlalchemy import String, Integer, DateTime, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy.sql import func

from app.db.database import Base


class Document(Base):
    __tablename__ = "documents"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True
    )

    filename: Mapped[str] = mapped_column(
        String(255),
        nullable=False
    )

    status: Mapped[str] = mapped_column(
        String(50),
        default="uploaded"
    )

    created_at = mapped_column(
        DateTime(timezone=True),
        server_default=func.now()
    )

    company_id: Mapped[int] = mapped_column(ForeignKey("companies.id"), index=True)
    visibility: Mapped[str] = mapped_column(String(10), default="all")
    department: Mapped[str] = mapped_column(String(50), default="general")
    allowed_roles: Mapped[str] = mapped_column(String(255), default="")
