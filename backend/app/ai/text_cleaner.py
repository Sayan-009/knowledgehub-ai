import re
import unicodedata


def clean_text(text: str) -> str:
    """Clean and normalize extracted text."""
    if not text:
        return ""

    # Remove null bytes
    text = text.replace("\x00", "")

    # Normalize unicode characters
    text = unicodedata.normalize("NFKD", text)

    # Remove control characters except newlines and tabs
    text = re.sub(r"[\x01-\x08\x0b\x0c\x0e-\x1f\x7f]", "", text)

    # Strip leading/trailing whitespace per line
    lines = text.split("\n")
    lines = [line.strip() for line in lines]
    text = "\n".join(lines)

    # Collapse multiple spaces into single space
    text = re.sub(r"[^\S\n]+", " ", text)

    # Collapse multiple newlines (3+) into double newline
    text = re.sub(r"\n{3,}", "\n\n", text)

    # Strip leading/trailing whitespace
    text = text.strip()

    return text
