from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.core.security import create_access_token, hash_password, verify_password
from app.models.user import User, UserRole
from app.repositories.user_repository import (
    create_user,
    get_user_by_email,
    get_user_by_phone,
)
from app.schemas.auth import TokenResponse, UserLogin, UserRegister, UserResponse


def register_user(
    db: Session,
    data: UserRegister,
) -> User:
    existing_email = get_user_by_email(
        db,
        data.email,
    )

    if existing_email:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email is already registered",
        )

    if data.phone:
        existing_phone = get_user_by_phone(
            db,
            data.phone,
        )

        if existing_phone:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Phone number is already registered",
            )

    if data.role == UserRole.ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin accounts cannot be created through registration",
        )

    user = User(
        full_name=data.full_name.strip(),
        email=data.email.lower(),
        phone=data.phone,
        hashed_password=hash_password(data.password),
        role=data.role,
    )

    return create_user(
        db,
        user,
    )


def authenticate_user(
    db: Session,
    data: UserLogin,
) -> TokenResponse:
    user = get_user_by_email(
        db,
        data.email,
    )

    if user is None or not verify_password(
        data.password,
        user.hashed_password,
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User account is inactive",
        )

    access_token = create_access_token(
        str(user.id),
    )

    user_response = UserResponse.model_validate(user)

    return TokenResponse(
        access_token=access_token,
        token_type="bearer",
        user=user_response,
    )