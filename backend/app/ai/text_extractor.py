import fitz  # PyMuPDF


def extract_text(file_path: str, file_type: str) -> tuple[str, int]:
    """Extract text from a file. Returns (text, page_count)."""
    if file_type == ".pdf":
        return _extract_from_pdf(file_path)
    elif file_type == ".txt":
        return _extract_from_txt(file_path)
    else:
        raise ValueError(f"Unsupported file type: {file_type}")


def _extract_from_pdf(file_path: str) -> tuple[str, int]:
    """Extract text from PDF using PyMuPDF."""
    doc = fitz.open(file_path)
    text_parts = []
    page_count = len(doc)
    for page_num in range(page_count):
        page = doc[page_num]
        text = page.get_text()
        if text.strip():
            text_parts.append(f"[Page {page_num + 1}]\n{text}")
    doc.close()
    return "\n\n".join(text_parts), page_count


def _extract_from_txt(file_path: str) -> tuple[str, int]:
    """Extract text from a plain text file."""
    with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
        text = f.read()
    return text, 1
