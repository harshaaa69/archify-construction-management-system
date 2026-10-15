
from datetime import datetime, timezone
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.message import Message
from app.models.notification import Notification, NotificationType
from app.models.user import User, UserRole
from app.repositories.message_repository import (
    create_message,
    get_conversation_messages,
    get_message_by_id,
    get_project_messages,
    get_user_unread_message_count,
    get_user_unread_messages,
    mark_conversation_messages_read,
    update_message,
)
from app.repositories.user_repository import get_user_by_id
from app.schemas.message import (
    MessageCreate,
    MessageUnreadCountResponse,
)
from app.services.project_service import get_project


MESSAGING_ROLES = {
    UserRole.CLIENT,
    UserRole.ARCHITECT,
    UserRole.CIVIL_ENGINEER,
    UserRole.CONTRACTOR,
    UserRole.ADMIN,
}


def get_project_participant_ids(project) -> set[UUID]:
    return {
        user_id
        for user_id in (
            project.client_id,
            project.architect_id,
            project.civil_engineer_id,
            project.contractor_id,
        )
        if user_id is not None
    }


def validate_message_access(
    db: Session,
    project_id: UUID,
    current_user: User,
):
    project = get_project(
        db,
        project_id,
        current_user,
    )

    if current_user.role not in MESSAGING_ROLES:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to access project messaging",
        )

    participant_ids = get_project_participant_ids(project)

    if (
        current_user.role != UserRole.ADMIN
        and current_user.id not in participant_ids
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not a participant in this project",
        )

    return project


def validate_recipient(
    db: Session,
    project,
    recipient_id: UUID,
    current_user: User,
) -> User:
    if recipient_id == current_user.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You cannot send a message to yourself",
        )

    recipient = get_user_by_id(
        db,
        recipient_id,
    )

    if recipient is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Message recipient not found",
        )

    participant_ids = get_project_participant_ids(project)

    if recipient.id not in participant_ids:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Recipient is not assigned to this project",
        )

    return recipient


def send_project_message(
    db: Session,
    project_id: UUID,
    data: MessageCreate,
    current_user: User,
) -> Message:
    project = validate_message_access(
        db,
        project_id,
        current_user,
    )

    validate_recipient(
        db,
        project,
        data.recipient_id,
        current_user,
    )

    try:
        message = Message(
            project_id=project.id,
            sender_id=current_user.id,
            recipient_id=data.recipient_id,
            content=data.content,
            is_read=False,
        )

        db.add(message)
        db.flush()

        notification = Notification(
            user_id=data.recipient_id,
            project_id=project.id,
            type=NotificationType.GENERAL,
            title="New project message",
            message="You have received a new message in your construction project.",
            related_entity_id=message.id,
        )

        db.add(notification)
        db.commit()
        db.refresh(message)

        return message

    except Exception:
        db.rollback()
        raise


def list_current_user_project_messages(
    db: Session,
    project_id: UUID,
    current_user: User,
) -> list[Message]:
    project = validate_message_access(
        db,
        project_id,
        current_user,
    )

    return get_project_messages(
        db,
        project.id,
        current_user.id,
    )


def list_project_conversation(
    db: Session,
    project_id: UUID,
    other_user_id: UUID,
    current_user: User,
) -> list[Message]:
    project = validate_message_access(
        db,
        project_id,
        current_user,
    )

    validate_recipient(
        db,
        project,
        other_user_id,
        current_user,
    )

    return get_conversation_messages(
        db,
        project.id,
        current_user.id,
        other_user_id,
    )


def list_current_user_unread_messages(
    db: Session,
    project_id: UUID,
    current_user: User,
) -> list[Message]:
    project = validate_message_access(
        db,
        project_id,
        current_user,
    )

    return get_user_unread_messages(
        db,
        project.id,
        current_user.id,
    )


def get_current_user_unread_message_count(
    db: Session,
    project_id: UUID,
    current_user: User,
) -> MessageUnreadCountResponse:
    project = validate_message_access(
        db,
        project_id,
        current_user,
    )

    unread_count = get_user_unread_message_count(
        db,
        project.id,
        current_user.id,
    )

    return MessageUnreadCountResponse(
        unread_count=unread_count,
    )


def get_project_message(
    db: Session,
    project_id: UUID,
    message_id: UUID,
    current_user: User,
) -> Message:
    project = validate_message_access(
        db,
        project_id,
        current_user,
    )

    message = get_message_by_id(
        db,
        message_id,
    )

    if (
        message is None
        or message.project_id != project.id
        or current_user.id not in {
            message.sender_id,
            message.recipient_id,
        }
    ):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Message not found",
        )

    return message


def mark_project_message_read(
    db: Session,
    project_id: UUID,
    message_id: UUID,
    current_user: User,
) -> Message:
    message = get_project_message(
        db,
        project_id,
        message_id,
        current_user,
    )

    if message.recipient_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the recipient can mark this message as read",
        )

    if message.is_read:
        return message

    message.is_read = True
    message.read_at = datetime.now(timezone.utc)

    return update_message(
        db,
        message,
    )


def mark_project_conversation_read(
    db: Session,
    project_id: UUID,
    other_user_id: UUID,
    current_user: User,
) -> int:
    project = validate_message_access(
        db,
        project_id,
        current_user,
    )

    validate_recipient(
        db,
        project,
        other_user_id,
        current_user,
    )

    return mark_conversation_messages_read(
        db,
        project.id,
        current_user.id,
        other_user_id,
        datetime.now(timezone.utc),
    )
