from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from app.api.deps import get_db, get_current_user
from app.models.user import User
from app.schemas.summary import SummaryRequest, SummaryResponse
from app.services import summary_service

router = APIRouter(prefix="/summary", tags=["Summary"])


@router.post("/documents/{document_id}/summary", response_model=SummaryResponse)
async def generate_summary(
    document_id: int,
    data: SummaryRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Generate a summary of a document."""
    return await summary_service.generate_summary(
        db, current_user, document_id, data
    )
