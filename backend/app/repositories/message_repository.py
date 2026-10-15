
from datetime import datetime
from uuid import UUID

from sqlalchemy import CursorResult, func, or_, select, update
from sqlalchemy.orm import Session

from app.models.message import Message


def create_message(
    db: Session,
    message: Message,
) -> Message:
    db.add(message)
    db.commit()
    db.refresh(message)
    return message


def get_message_by_id(
    db: Session,
    message_id: UUID,
) -> Message | None:
    return db.get(Message, message_id)


def get_project_messages(
    db: Session,
    project_id: UUID,
    user_id: UUID,
) -> list[Message]:
    statement = (
        select(Message)
        .where(
            Message.project_id == project_id,
            or_(
                Message.sender_id == user_id,
                Message.recipient_id == user_id,
            ),
        )
        .order_by(
            Message.created_at.asc(),
            Message.id.asc(),
        )
    )

    return list(db.scalars(statement).all())


def get_conversation_messages(
    db: Session,
    project_id: UUID,
    first_user_id: UUID,
    second_user_id: UUID,
) -> list[Message]:
    statement = (
        select(Message)
        .where(
            Message.project_id == project_id,
            or_(
                (
                    (Message.sender_id == first_user_id)
                    & (Message.recipient_id == second_user_id)
                ),
                (
                    (Message.sender_id == second_user_id)
                    & (Message.recipient_id == first_user_id)
                ),
            ),
        )
        .order_by(
            Message.created_at.asc(),
            Message.id.asc(),
        )
    )

    return list(db.scalars(statement).all())


def get_user_unread_message_count(
    db: Session,
    project_id: UUID,
    user_id: UUID,
) -> int:
    statement = select(func.count(Message.id)).where(
        Message.project_id == project_id,
        Message.recipient_id == user_id,
        Message.is_read.is_(False),
    )

    return int(db.scalar(statement) or 0)


def get_user_unread_messages(
    db: Session,
    project_id: UUID,
    user_id: UUID,
) -> list[Message]:
    statement = (
        select(Message)
        .where(
            Message.project_id == project_id,
            Message.recipient_id == user_id,
            Message.is_read.is_(False),
        )
        .order_by(
            Message.created_at.asc(),
            Message.id.asc(),
        )
    )

    return list(db.scalars(statement).all())


def update_message(
    db: Session,
    message: Message,
) -> Message:
    db.add(message)
    db.commit()
    db.refresh(message)
    return message


def mark_conversation_messages_read(
    db: Session,
    project_id: UUID,
    recipient_id: UUID,
    sender_id: UUID,
    read_at: datetime,
) -> int:
    statement = (
        update(Message)
        .where(
            Message.project_id == project_id,
            Message.recipient_id == recipient_id,
            Message.sender_id == sender_id,
            Message.is_read.is_(False),
        )
        .values(
            is_read=True,
            read_at=read_at,
        )
    )

    result: CursorResult = db.connection().execute(statement)
    updated_count = result.rowcount
    db.commit()

    return max(updated_count, 0)
