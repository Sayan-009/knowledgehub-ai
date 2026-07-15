from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, delete
from app.models.chat import ChatSession, Message
from app.models.user import User
from app.schemas.chat import (
    ChatSessionCreate, ChatSessionResponse, MessageResponse, ChatResponse
)
from app.ai.rag_service import get_rag_service
from app.core.exceptions import NotFoundException, ForbiddenException
import logging

logger = logging.getLogger(__name__)


async def create_session(
    db: AsyncSession,
    user: User,
    data: ChatSessionCreate
) -> ChatSessionResponse:
    """Create a new chat session."""
    title = data.title if data.title else "New Chat"
    session = ChatSession(user_id=user.id, title=title)
    db.add(session)
    await db.commit()
    await db.refresh(session)
    return ChatSessionResponse.model_validate(session)


async def list_sessions(db: AsyncSession, user: User) -> list[ChatSessionResponse]:
    """List all chat sessions for the user, newest first."""
    result = await db.execute(
        select(ChatSession)
        .where(ChatSession.user_id == user.id)
        .order_by(ChatSession.created_at.desc())
    )
    sessions = result.scalars().all()
    return [ChatSessionResponse.model_validate(s) for s in sessions]


async def get_session(db: AsyncSession, user: User, session_id: int) -> ChatSession:
    """Fetch a session with ownership check."""
    result = await db.execute(
        select(ChatSession).where(ChatSession.id == session_id)
    )
    session = result.scalar_one_or_none()
    if not session:
        raise NotFoundException("Chat session not found")
    if session.user_id != user.id:
        raise ForbiddenException("Access denied")
    return session


async def delete_session(db: AsyncSession, user: User, session_id: int) -> dict:
    """Delete a chat session and all its messages."""
    session = await get_session(db, user, session_id)
    await db.execute(delete(Message).where(Message.session_id == session_id))
    await db.delete(session)
    await db.commit()
    return {"message": "Chat session deleted"}


async def get_messages(
    db: AsyncSession,
    user: User,
    session_id: int
) -> list[MessageResponse]:
    """Get all messages for a session."""
    await get_session(db, user, session_id)  # ownership check
    result = await db.execute(
        select(Message)
        .where(Message.session_id == session_id)
        .order_by(Message.timestamp.asc())
    )
    messages = result.scalars().all()
    return [MessageResponse.model_validate(m) for m in messages]


async def send_message(
    db: AsyncSession,
    user: User,
    session_id: int,
    content: str
) -> ChatResponse:
    """Save user message, run RAG, save AI response, return answer."""
    session = await get_session(db, user, session_id)

    # Save user message
    user_msg = Message(session_id=session_id, sender="user", content=content)
    db.add(user_msg)
    await db.commit()

    # Get conversation history (last 10 messages)
    result = await db.execute(
        select(Message)
        .where(Message.session_id == session_id)
        .order_by(Message.timestamp.desc())
        .limit(10)
    )
    history_rows = result.scalars().all()
    chat_history = [
        {"sender": m.sender, "content": m.content}
        for m in reversed(history_rows)
        if m.id != user_msg.id
    ]

    # Run RAG
    rag_service = get_rag_service()
    rag_result = rag_service.query(
        user_id=user.id,
        question=content,
        chat_history=chat_history
    )

    # Auto-name the session from the first user message
    if session.title == "New Chat":
        title = content[:50] + ("..." if len(content) > 50 else "")
        session.title = title
        await db.commit()

    # Save AI response
    ai_msg = Message(
        session_id=session_id,
        sender="ai",
        content=rag_result["response"],
        sources=rag_result["sources"]
    )
    db.add(ai_msg)
    await db.commit()

    return ChatResponse(
        response=rag_result["response"],
        sources=rag_result["sources"]
    )
