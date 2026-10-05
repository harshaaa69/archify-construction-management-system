from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.user import User, UserRole


def create_user(
    db: Session,
    user: User,
) -> User:
    db.add(user)
    db.commit()
    db.refresh(user)

    return user


def get_user_by_id(
    db: Session,
    user_id: UUID,
) -> User | None:
    return db.get(
        User,
        user_id,
    )


def get_user_by_email(
    db: Session,
    email: str,
) -> User | None:
    statement = select(User).where(
        User.email == email,
    )

    return db.scalar(statement)


def get_user_by_phone(
    db: Session,
    phone: str,
) -> User | None:
    statement = select(User).where(
        User.phone == phone,
    )

    return db.scalar(statement)


def get_users(
    db: Session,
    role: UserRole | None = None,
) -> list[User]:
    statement = select(User)

    if role is not None:
        statement = statement.where(
            User.role == role,
        )

    statement = statement.order_by(
        User.full_name.asc(),
    )

    return list(
        db.scalars(statement).all()
    )