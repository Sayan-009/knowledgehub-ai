from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.models.user import User
from app.schemas.user import UserResponse, UserUpdate, PasswordChange
from app.core.security import hash_password, verify_password
from app.core.exceptions import BadRequestException
from app.vectorstore.vector_service import delete_user_vectors
import logging

logger = logging.getLogger(__name__)


async def get_profile(user: User) -> UserResponse:
    return UserResponse.model_validate(user)


async def update_profile(db: AsyncSession, user: User, update_data: UserUpdate) -> UserResponse:
    if update_data.name is not None:
        user.name = update_data.name

    if update_data.email is not None:
        new_email = update_data.email.lower()
        if new_email != user.email:
            result = await db.execute(select(User).where(User.email == new_email))
            existing = result.scalar_one_or_none()
            if existing:
                raise BadRequestException("Email already in use")
            user.email = new_email

    await db.commit()
    await db.refresh(user)
    return UserResponse.model_validate(user)


async def change_password(db: AsyncSession, user: User, password_data: PasswordChange) -> dict:
    if not verify_password(password_data.current_password, user.hashed_password):
        raise BadRequestException("Current password is incorrect")

    user.hashed_password = hash_password(password_data.new_password)
    await db.commit()
    return {"message": "Password changed successfully"}


async def delete_account(db: AsyncSession, user: User) -> dict:
    try:
        delete_user_vectors(user.id)
    except Exception as e:
        logger.warning(f"Error deleting user vectors: {e}")

    await db.delete(user)
    await db.commit()
    return {"message": "Account deleted successfully"}
