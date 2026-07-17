from typing import List, Dict, Any, Optional
from app.vectorstore.chroma_client import get_or_create_collection
import logging

logger = logging.getLogger(__name__)


def store_chunks(
    user_id: int,
    document_id: int,
    document_name: str,
    chunks: List[Dict[str, Any]],
    embeddings: List[List[float]]
) -> None:
    """Store document chunks and their embeddings in ChromaDB."""
    if not chunks:
        return

    collection = get_or_create_collection(user_id)

    ids = [f"doc_{document_id}_chunk_{chunk['chunk_index']}" for chunk in chunks]
    documents = [chunk["text"] for chunk in chunks]
    metadatas = [
        {
            "document_id": str(document_id),
            "document_name": document_name,
            "chunk_index": chunk["chunk_index"],
        }
        for chunk in chunks
    ]

    collection.add(
        ids=ids,
        embeddings=embeddings,
        documents=documents,
        metadatas=metadatas
    )
    logger.info(f"Stored {len(chunks)} chunks for document {document_id}")


def search_similar(
    user_id: int,
    query_embedding: List[float],
    top_k: int = 15
) -> List[Dict[str, Any]]:
    """Search for similar chunks in the user's ChromaDB collection."""
    try:
        collection = get_or_create_collection(user_id)
        count = collection.count()
        if count == 0:
            return []

        actual_k = min(top_k, count)
        results = collection.query(
            query_embeddings=[query_embedding],
            n_results=actual_k,
            include=["documents", "metadatas", "distances"]
        )

        formatted = []
        if results and results["ids"] and results["ids"][0]:
            for i, doc_id in enumerate(results["ids"][0]):
                distance = results["distances"][0][i] if results["distances"] else 1.0
                score = 1 - distance  # Convert distance to similarity score
                formatted.append({
                    "text": results["documents"][0][i],
                    "metadata": results["metadatas"][0][i],
                    "score": round(score, 4),
                    "id": doc_id
                })
        return formatted
    except Exception as e:
        logger.error(f"Error searching ChromaDB: {e}")
        return []


def delete_document_vectors(user_id: int, document_id: int) -> None:
    """Remove all vectors for a specific document from ChromaDB."""
    try:
        collection = get_or_create_collection(user_id)
        results = collection.get(
            where={"document_id": str(document_id)},
            include=[]
        )
        if results and results["ids"]:
            collection.delete(ids=results["ids"])
            logger.info(f"Deleted {len(results['ids'])} vectors for document {document_id}")
    except Exception as e:
        logger.error(f"Error deleting document vectors: {e}")


def delete_user_vectors(user_id: int) -> None:
    """Delete the entire ChromaDB collection for a user."""
    try:
        from app.vectorstore.chroma_client import get_chroma_client
        client = get_chroma_client()
        collection_name = f"user_{user_id}"
        try:
            client.delete_collection(collection_name)
            logger.info(f"Deleted collection for user {user_id}")
        except Exception:
            pass  # Collection may not exist
    except Exception as e:
        logger.error(f"Error deleting user vectors: {e}")
