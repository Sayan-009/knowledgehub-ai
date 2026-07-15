import logging
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.models.document import Document
from app.ai.text_extractor import extract_text
from app.ai.text_cleaner import clean_text
from app.ai.text_chunker import chunk_text
from app.ai.embedding_service import get_embedding_service
from app.vectorstore.vector_service import store_chunks

logger = logging.getLogger(__name__)


async def process_document(
    document_id: int,
    file_path: str,
    file_type: str,
    user_id: int
) -> None:
    """
    Full AI processing pipeline for a document:
    1. Extract text from the file
    2. Clean the text
    3. Split into chunks
    4. Generate embeddings
    5. Store in ChromaDB
    6. Update document status in DB
    """
    # We need a fresh DB session since this runs as a background task
    from app.database.session import async_session_factory

    async with async_session_factory() as db:
        try:
            logger.info(f"Processing document {document_id}...")

            # Fetch document record
            result = await db.execute(select(Document).where(Document.id == document_id))
            document = result.scalar_one_or_none()
            if not document:
                logger.error(f"Document {document_id} not found in DB")
                return

            document_name = document.original_filename

            # Step 1: Extract text
            raw_text, page_count = extract_text(file_path, file_type)
            if not raw_text.strip():
                logger.warning(f"No text extracted from document {document_id}")
                document.is_processed = True
                await db.commit()
                return

            # Step 2: Clean text
            cleaned_text = clean_text(raw_text)

            # Step 3: Chunk text
            chunks = chunk_text(cleaned_text)

            # Step 4: Generate embeddings
            embedding_service = get_embedding_service()
            texts = [chunk["text"] for chunk in chunks]
            embeddings = embedding_service.generate_embeddings(texts)

            # Step 5: Store in ChromaDB
            store_chunks(
                user_id=user_id,
                document_id=document_id,
                document_name=document_name,
                chunks=chunks,
                embeddings=embeddings
            )

            # Step 6: Update document metadata
            document.is_processed = True
            document.chunk_count = len(chunks)
            document.page_count = page_count

            await db.commit()
            logger.info(
                f"Document {document_id} processed: {len(chunks)} chunks, {page_count} pages"
            )

        except Exception as e:
            logger.error(f"Error processing document {document_id}: {e}")
            # Mark as failed but still committed so is_processed stays False
            await db.rollback()
