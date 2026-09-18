from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.user import User


def get_user_by_email(
    db: Session,
    email: str,
) -> User | None:
    statement = select(User).where(User.email == email.lower())

    return db.scalar(statement)


def get_user_by_phone(
    db: Session,
    phone: str,
) -> User | None:
    statement = select(User).where(User.phone == phone)

    return db.scalar(statement)


def create_user(
    db: Session,
    user: User,
) -> User:
    db.add(user)
    db.commit()
    db.refresh(user)

    return user