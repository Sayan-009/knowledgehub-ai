import os
from fastapi import APIRouter, Depends, UploadFile, File, BackgroundTasks
from fastapi.responses import FileResponse
from sqlalchemy.ext.asyncio import AsyncSession
from app.api.deps import get_db, get_current_user
from app.models.user import User
from app.schemas.document import DocumentResponse, DocumentUpdate, DocumentListResponse
from app.services import document_service
from app.services.processing_service import process_document
from app.core.config import settings

router = APIRouter(prefix="/documents", tags=["Documents"])


@router.post("/upload", response_model=DocumentResponse, status_code=201)
async def upload_document(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Upload a document and trigger background processing."""
    document = await document_service.upload_document(db, current_user, file)

    file_path = os.path.join(settings.UPLOAD_DIR, document.filename)
    background_tasks.add_task(
        process_document,
        document_id=document.id,
        file_path=file_path,
        file_type=document.file_type,
        user_id=current_user.id
    )

    return DocumentResponse.model_validate(document)


@router.get("/", response_model=DocumentListResponse)
async def list_documents(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """List all documents for the current user."""
    return await document_service.list_documents(db, current_user)


@router.get("/{document_id}", response_model=DocumentResponse)
async def get_document(
    document_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get document details."""
    doc = await document_service.get_document(db, current_user, document_id)
    return DocumentResponse.model_validate(doc)


@router.put("/{document_id}", response_model=DocumentResponse)
async def rename_document(
    document_id: int,
    update_data: DocumentUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Rename a document."""
    return await document_service.rename_document(
        db, current_user, document_id, update_data.original_filename
    )


@router.delete("/{document_id}")
async def delete_document(
    document_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Delete a document."""
    return await document_service.delete_document(db, current_user, document_id)


@router.get("/{document_id}/download")
async def download_document(
    document_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Download the original document file."""
    file_path, original_name = await document_service.get_document_path(
        db, current_user, document_id
    )
    return FileResponse(
        path=file_path,
        filename=original_name,
        media_type="application/octet-stream"
    )
