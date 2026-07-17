import os
import chromadb
from chromadb.config import Settings
from app.core.config import settings

# Disable annoying telemetry warnings
os.environ["ANONYMIZED_TELEMETRY"] = "False"
import os

_chroma_client = None


def get_chroma_client() -> chromadb.ClientAPI:
    """Return a singleton ChromaDB persistent client."""
    global _chroma_client
    if _chroma_client is None:
        os.makedirs(settings.CHROMA_PERSIST_DIR, exist_ok=True)
        _chroma_client = chromadb.PersistentClient(
            path=settings.CHROMA_PERSIST_DIR,
            settings=Settings(anonymized_telemetry=False)
        )
    return _chroma_client


def get_or_create_collection(user_id: int) -> chromadb.Collection:
    """Get or create a ChromaDB collection for a specific user."""
    client = get_chroma_client()
    collection_name = f"user_{user_id}"
    return client.get_or_create_collection(
        name=collection_name,
        metadata={"hnsw:space": "cosine"}
    )
