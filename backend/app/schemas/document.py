from pydantic import BaseModel
from datetime import datetime


class DocumentResponse(BaseModel):
    id: int
    filename: str
    original_filename: str
    file_type: str
    file_size: int
    upload_date: datetime
    is_processed: bool
    chunk_count: int
    page_count: int

    model_config = {"from_attributes": True}


class DocumentUpdate(BaseModel):
    original_filename: str


class DocumentListResponse(BaseModel):
    documents: list[DocumentResponse]
    total: int
