from typing import List, Optional, Dict, Any
from app.ai.embedding_service import get_embedding_service
from app.vectorstore.vector_service import search_similar
from app.ai.llm_service import get_llm_service
import logging

logger = logging.getLogger(__name__)

_rag_service = None


class RAGService:
    def __init__(self):
        self.embedding_service = get_embedding_service()
        self.llm_service = get_llm_service()

    def query(
        self,
        user_id: int,
        question: str,
        chat_history: Optional[List[dict]] = None
    ) -> Dict[str, Any]:
        """
        Full RAG pipeline:
        1. Embed the question
        2. Search ChromaDB for similar chunks
        3. Build context
        4. Generate answer via LLM
        5. Return answer + sources
        """
        # Step 1: Embed question
        query_embedding = self.embedding_service.generate_embedding(question)

        # Step 2: Retrieve top-k similar chunks
        similar_chunks = search_similar(user_id, query_embedding, top_k=5)

        # Step 3: Build context string
        sources = []
        context_parts = []

        for chunk in similar_chunks:
            doc_name = chunk["metadata"].get("document_name", "Unknown Document")
            chunk_text = chunk["text"]
            score = chunk["score"]

            context_parts.append(
                f"[Source: {doc_name}]\n{chunk_text}"
            )

            # Deduplicate sources by document name
            doc_id = chunk["metadata"].get("document_id")
            if not any(s["document_name"] == doc_name for s in sources):
                sources.append({
                    "document_id": int(doc_id) if doc_id else None,
                    "document_name": doc_name,
                    "chunk_text": chunk_text[:200] + "..." if len(chunk_text) > 200 else chunk_text,
                    "score": score
                })

        if context_parts:
            context = "\n\n---\n\n".join(context_parts)
        else:
            context = "No relevant documents found in your knowledge base."

        # Step 4: Generate LLM response
        response_text = self.llm_service.generate_response(
            context=context,
            question=question,
            chat_history=chat_history
        )

        return {
            "response": response_text,
            "sources": sources
        }


def get_rag_service() -> RAGService:
    """Return a singleton RAG service."""
    global _rag_service
    if _rag_service is None:
        _rag_service = RAGService()
    return _rag_service
