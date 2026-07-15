import os
import aiofiles
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from fastapi import UploadFile
from app.models.document import Document
from app.models.user import User
from app.schemas.document import DocumentResponse, DocumentListResponse
from app.core.config import settings
from app.core.exceptions import NotFoundException, BadRequestException
from app.utils.file_utils import (
    validate_file_type, validate_file_size,
    generate_unique_filename, get_file_extension, ensure_upload_dir
)
from app.vectorstore.vector_service import delete_document_vectors
import logging

logger = logging.getLogger(__name__)


async def upload_document(db: AsyncSession, user: User, file: UploadFile) -> Document:
    if not validate_file_type(file.filename):
        raise BadRequestException(
            f"Unsupported file type. Allowed: {', '.join(settings.ALLOWED_EXTENSIONS)}"
        )

    content = await file.read()
    if not validate_file_size(len(content)):
        raise BadRequestException(
            f"File too large. Maximum size: {settings.MAX_FILE_SIZE // (1024 * 1024)}MB"
        )

    ensure_upload_dir()

    stored_filename = generate_unique_filename(file.filename)
    file_path = os.path.join(settings.UPLOAD_DIR, stored_filename)

    async with aiofiles.open(file_path, "wb") as f:
        await f.write(content)

    document = Document(
        user_id=user.id,
        filename=stored_filename,
        original_filename=file.filename,
        file_type=get_file_extension(file.filename),
        file_size=len(content),
        is_processed=False,
    )
    db.add(document)
    await db.commit()
    await db.refresh(document)

    logger.info(f"Document uploaded: {file.filename} -> {stored_filename}")
    return document


async def list_documents(db: AsyncSession, user: User) -> DocumentListResponse:
    result = await db.execute(
        select(Document)
        .where(Document.user_id == user.id)
        .order_by(Document.upload_date.desc())
    )
    documents = result.scalars().all()

    return DocumentListResponse(
        documents=[DocumentResponse.model_validate(doc) for doc in documents],
        total=len(documents)
    )


async def get_document(db: AsyncSession, user: User, document_id: int) -> Document:
    result = await db.execute(
        select(Document).where(
            Document.id == document_id,
            Document.user_id == user.id
        )
    )
    document = result.scalar_one_or_none()
    if not document:
        raise NotFoundException("Document not found")
    return document


async def rename_document(
    db: AsyncSession, user: User, document_id: int, new_name: str
) -> DocumentResponse:
    document = await get_document(db, user, document_id)
    document.original_filename = new_name
    await db.commit()
    await db.refresh(document)
    return DocumentResponse.model_validate(document)


async def delete_document(db: AsyncSession, user: User, document_id: int) -> dict:
    document = await get_document(db, user, document_id)

    file_path = os.path.join(settings.UPLOAD_DIR, document.filename)
    if os.path.exists(file_path):
        os.remove(file_path)
        logger.info(f"Deleted file: {file_path}")

    try:
        delete_document_vectors(user.id, document_id)
    except Exception as e:
        logger.warning(f"Error deleting vectors: {e}")

    await db.delete(document)
    await db.commit()

    return {"message": "Document deleted successfully"}


async def get_document_path(
    db: AsyncSession, user: User, document_id: int
) -> tuple[str, str]:
    document = await get_document(db, user, document_id)
    file_path = os.path.join(settings.UPLOAD_DIR, document.filename)

    if not os.path.exists(file_path):
        raise NotFoundException("File not found on disk")

    return file_path, document.original_filename
