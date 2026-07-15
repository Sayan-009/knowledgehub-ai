from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.models.user import User
from app.schemas.auth import RegisterRequest, LoginRequest, TokenResponse
from app.core.security import hash_password, verify_password, create_access_token
from app.core.exceptions import BadRequestException, UnauthorizedException


async def register(db: AsyncSession, register_data: RegisterRequest) -> TokenResponse:
    """Register a new user and return a token."""
    result = await db.execute(select(User).where(User.email == register_data.email.lower()))
    existing_user = result.scalar_one_or_none()
    if existing_user:
        raise BadRequestException("Email already registered")

    user = User(
        name=register_data.name,
        email=register_data.email.lower(),
        hashed_password=hash_password(register_data.password)
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)

    access_token = create_access_token(data={"sub": str(user.id)})
    return TokenResponse(access_token=access_token)


async def login(db: AsyncSession, login_data: LoginRequest) -> TokenResponse:
    """Authenticate user and return a token."""
    result = await db.execute(select(User).where(User.email == login_data.email.lower()))
    user = result.scalar_one_or_none()

    if not user or not verify_password(login_data.password, user.hashed_password):
        raise UnauthorizedException("Invalid email or password")

    access_token = create_access_token(data={"sub": str(user.id)})
    return TokenResponse(access_token=access_token)
