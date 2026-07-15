from fastapi import FastAPI
from contextlib import asynccontextmanager
from app.database.session import init_db
from app.api.v1.router import api_router
from app.middleware.cors import setup_cors
from app.core.exceptions import register_exception_handlers
from app.utils.file_utils import ensure_upload_dir
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application startup and shutdown events."""
    logger.info("Starting KnowledgeHub AI...")
    await init_db()
    ensure_upload_dir()
    logger.info("KnowledgeHub AI started successfully!")
    yield
    logger.info("Shutting down KnowledgeHub AI...")


app = FastAPI(
    title="KnowledgeHub AI",
    description="AI-powered knowledge management platform",
    version="1.0.0",
    lifespan=lifespan
)

# Setup middleware
setup_cors(app)

# Register exception handlers
register_exception_handlers(app)

# Include API routes
app.include_router(api_router)


@app.get("/", tags=["Health"])
async def health_check():
    """Health check endpoint."""
    return {"status": "healthy", "app": "KnowledgeHub AI"}
