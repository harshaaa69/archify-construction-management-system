from datetime import datetime, timezone
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.notification import Notification
from app.models.project import Project
from app.models.user import User
from app.repositories.notification_repository import (
    create_notification,
    get_notification_by_id,
    get_user_notifications,
    get_user_unread_count,
    get_user_unread_notifications,
    mark_all_user_notifications_read,
    update_notification,
)
from app.repositories.user_repository import get_user_by_id
from app.schemas.notification import (
    NotificationCreate,
    NotificationUnreadCountResponse,
)


def create_user_notification(
    db: Session,
    data: NotificationCreate,
) -> Notification:
    recipient = get_user_by_id(
        db,
        data.user_id,
    )

    if recipient is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Notification recipient not found",
        )

    if data.project_id is not None:
        project = db.get(
            Project,
            data.project_id,
        )

        if project is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Project not found",
            )

    notification = Notification(
        user_id=data.user_id,
        project_id=data.project_id,
        type=data.type,
        title=data.title,
        message=data.message,
        related_entity_id=data.related_entity_id,
    )

    return create_notification(
        db,
        notification,
    )


def list_current_user_notifications(
    db: Session,
    current_user: User,
) -> list[Notification]:
    return get_user_notifications(
        db,
        current_user.id,
    )


def list_current_user_unread_notifications(
    db: Session,
    current_user: User,
) -> list[Notification]:
    return get_user_unread_notifications(
        db,
        current_user.id,
    )


def get_current_user_unread_count(
    db: Session,
    current_user: User,
) -> NotificationUnreadCountResponse:
    unread_count = get_user_unread_count(
        db,
        current_user.id,
    )

    return NotificationUnreadCountResponse(
        unread_count=unread_count,
    )


def get_current_user_notification(
    db: Session,
    notification_id: UUID,
    current_user: User,
) -> Notification:
    notification = get_notification_by_id(
        db,
        notification_id,
    )

    if (
        notification is None
        or notification.user_id != current_user.id
    ):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Notification not found",
        )

    return notification


def mark_notification_as_read(
    db: Session,
    notification_id: UUID,
    current_user: User,
) -> Notification:
    notification = get_current_user_notification(
        db,
        notification_id,
        current_user,
    )

    if notification.is_read:
        return notification

    notification.is_read = True
    notification.read_at = datetime.now(
        timezone.utc,
    )

    return update_notification(
        db,
        notification,
    )


def mark_all_notifications_as_read(
    db: Session,
    current_user: User,
) -> None:
    read_at = datetime.now(
        timezone.utc,
    )

    mark_all_user_notifications_read(
        db,
        current_user.id,
        read_at,
    )