from sqlalchemy.ext.asyncio import AsyncSession
from app.models.user import User
from app.schemas.search import SearchRequest, SearchResponse, SearchResult
from app.ai.embedding_service import get_embedding_service
from app.vectorstore.vector_service import search_similar
import logging

logger = logging.getLogger(__name__)


async def search(
    db: AsyncSession,
    user: User,
    request: SearchRequest
) -> SearchResponse:
    """Perform semantic search across user's documents."""
    embedding_service = get_embedding_service()
    query_embedding = embedding_service.generate_embedding(request.query)

    raw_results = search_similar(user.id, query_embedding, top_k=request.top_k)

    results = []
    for item in raw_results:
        metadata = item.get("metadata", {})
        doc_id_raw = metadata.get("document_id")
        results.append(SearchResult(
            document_id=int(doc_id_raw) if doc_id_raw else 0,
            document_name=metadata.get("document_name", "Unknown"),
            chunk_text=item["text"],
            score=item["score"],
            page_info=None
        ))

    return SearchResponse(results=results, query=request.query)
