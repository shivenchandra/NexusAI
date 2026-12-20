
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

    chunks = []
    start = 0

    while start < len(text):
        end = min(start + chunk_size, len(text))

        chunk = text[start:end].strip()

        if chunk:
            chunks.append(chunk)

        if end == len(text):
            break

        start = end - overlap

    return chunks
