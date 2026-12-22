import re
from pypdf import PdfReader
from io import BytesIO


def extract_text(file_bytes: bytes):
    reader = PdfReader(BytesIO(file_bytes))

    extracted_text = ""

    for page in reader.pages:
        page_text = page.extract_text()

        if page_text:
            extracted_text += page_text + "\n"

    return extracted_text


def clean_text(text: str):
    lines = text.splitlines()

    cleaned_lines = [
        " ".join(line.split())
        for line in lines
        if line.strip()
    ]

    return "\n".join(cleaned_lines)


def chunk_text(text: str, chunk_size=1000, overlap=150):
    if chunk_size <= 0 or overlap < 0 or overlap >= chunk_size:
        raise ValueError("Invalid chunk size or overlap")

    units = [u.strip() for u in re.split(r"(?<=[.!?])\s+|\n+", text) if u.strip()]
    chunks, current = [], ""

    for unit in units:
        while len(unit) > chunk_size:
            if current:
                chunks.append(current)
                current = ""
            chunks.append(unit[:chunk_size])
            unit = unit[chunk_size - overlap:]

        if current and len(current) + len(unit) + 1 > chunk_size:
            chunks.append(current)
            tail = current[-overlap:] if overlap else ""
            tail = tail[tail.find(" ") + 1:] if " " in tail else ""
            current = f"{tail} {unit}".strip()
        else:
            current = f"{current} {unit}".strip() if current else unit

    if current:
        chunks.append(current)

    return chunks
