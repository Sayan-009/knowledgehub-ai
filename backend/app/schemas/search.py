from pydantic import BaseModel
from typing import Optional


class SearchRequest(BaseModel):
    query: str
    top_k: int = 15


class SearchResult(BaseModel):
    document_id: int
    document_name: str
    chunk_text: str
    score: float
    page_info: Optional[str] = None


class SearchResponse(BaseModel):
    results: list[SearchResult]
    query: str
