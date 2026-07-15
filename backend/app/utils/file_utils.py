import os
import uuid
from pathlib import Path
from app.core.config import settings


ALLOWED_EXTENSIONS = {".pdf", ".txt"}
MAX_FILE_SIZE = settings.MAX_FILE_SIZE  # 10MB


def validate_file_type(filename: str) -> bool:
    """Check if the file extension is allowed."""
    ext = get_file_extension(filename)
    return ext in ALLOWED_EXTENSIONS


def validate_file_size(size: int) -> bool:
    """Check if the file size is within the allowed limit."""
    return size <= MAX_FILE_SIZE


def generate_unique_filename(original: str) -> str:
    """Generate a unique filename using UUID while preserving extension."""
    ext = get_file_extension(original)
    return f"{uuid.uuid4().hex}{ext}"


def get_file_extension(filename: str) -> str:
    """Get the lowercase file extension including the dot."""
    return Path(filename).suffix.lower()


def ensure_upload_dir() -> None:
    """Create the upload directory if it does not exist."""
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)


def format_file_size(size_bytes: int) -> str:
    """Format file size in human-readable form."""
    if size_bytes < 1024:
        return f"{size_bytes} B"
    elif size_bytes < 1024 * 1024:
        return f"{size_bytes / 1024:.1f} KB"
    else:
        return f"{size_bytes / (1024 * 1024):.1f} MB"
