from uuid import UUID

from sqlalchemy import func, select, update
from sqlalchemy.orm import Session

from app.models.notification import Notification


def create_notification(
    db: Session,
    notification: Notification,
) -> Notification:
    db.add(notification)
    db.commit()
    db.refresh(notification)

    return notification


def get_notification_by_id(
    db: Session,
    notification_id: UUID,
) -> Notification | None:
    return db.get(
        Notification,
        notification_id,
    )


def get_user_notifications(
    db: Session,
    user_id: UUID,
) -> list[Notification]:
    statement = (
        select(Notification)
        .where(
            Notification.user_id == user_id,
        )
        .order_by(
            Notification.created_at.desc(),
        )
    )

    return list(
        db.scalars(statement).all()
    )


def get_user_unread_notifications(
    db: Session,
    user_id: UUID,
) -> list[Notification]:
    statement = (
        select(Notification)
        .where(
            Notification.user_id == user_id,
            Notification.is_read.is_(False),
        )
        .order_by(
            Notification.created_at.desc(),
        )
    )

    return list(
        db.scalars(statement).all()
    )


def get_user_unread_count(
    db: Session,
    user_id: UUID,
) -> int:
    statement = (
        select(func.count(Notification.id))
        .where(
            Notification.user_id == user_id,
            Notification.is_read.is_(False),
        )
    )

    return int(
        db.scalar(statement) or 0
    )


def update_notification(
    db: Session,
    notification: Notification,
) -> Notification:
    db.add(notification)
    db.commit()
    db.refresh(notification)

    return notification


def mark_all_user_notifications_read(
    db: Session,
    user_id: UUID,
    read_at,
) -> None:
    statement = (
        update(Notification)
        .where(
            Notification.user_id == user_id,
            Notification.is_read.is_(False),
        )
        .values(
            is_read=True,
            read_at=read_at,
        )
    )

    db.execute(statement)
    db.commit()