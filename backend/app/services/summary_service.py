from sqlalchemy.ext.asyncio import AsyncSession
from app.models.user import User
from app.schemas.summary import SummaryRequest, SummaryResponse
from app.services.document_service import get_document
from app.ai.text_extractor import extract_text
from app.ai.text_cleaner import clean_text
from app.ai.llm_service import get_llm_service
from app.core.config import settings
import os
import logging

logger = logging.getLogger(__name__)


async def generate_summary(
    db: AsyncSession,
    user: User,
    document_id: int,
    request: SummaryRequest
) -> SummaryResponse:
    """Generate a summary for a document."""
    # Ownership check
    document = await get_document(db, user, document_id)

    # Extract text from the stored file
    file_path = os.path.join(settings.UPLOAD_DIR, document.filename)

    if not os.path.exists(file_path):
        from app.core.exceptions import NotFoundException
        raise NotFoundException("Document file not found on disk")

    raw_text = extract_text(file_path, document.file_type)
    cleaned_text = clean_text(raw_text)

    if not cleaned_text.strip():
        return SummaryResponse(
            summary="Could not extract text from this document.",
            summary_type=request.summary_type,
            document_name=document.original_filename
        )

    llm_service = get_llm_service()
    summary_text = llm_service.generate_summary(cleaned_text, request.summary_type)

    return SummaryResponse(
        summary=summary_text,
        summary_type=request.summary_type,
        document_name=document.original_filename
    )
