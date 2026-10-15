
from uuid import UUID

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user, get_db
from app.models.user import User
from app.schemas.message import (
    MessageCreate,
    MessageResponse,
    MessageUnreadCountResponse,
)
from app.services.message_service import (
    get_current_user_unread_message_count,
    get_project_message,
    list_current_user_project_messages,
    list_current_user_unread_messages,
    list_project_conversation,
    mark_project_conversation_read,
    mark_project_message_read,
    send_project_message,
)


router = APIRouter(
    prefix="/projects/{project_id}/messages",
    tags=["Messages"],
)


@router.post(
    "",
    response_model=MessageResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_message(
    project_id: UUID,
    data: MessageCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return send_project_message(
        db,
        project_id,
        data,
        current_user,
    )


@router.get(
    "",
    response_model=list[MessageResponse],
)
def get_messages(
    project_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return list_current_user_project_messages(
        db,
        project_id,
        current_user,
    )


@router.get(
    "/unread",
    response_model=list[MessageResponse],
)
def get_unread_messages(
    project_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return list_current_user_unread_messages(
        db,
        project_id,
        current_user,
    )


@router.get(
    "/unread-count",
    response_model=MessageUnreadCountResponse,
)
def get_unread_count(
    project_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return get_current_user_unread_message_count(
        db,
        project_id,
        current_user,
    )


@router.get(
    "/conversation/{other_user_id}",
    response_model=list[MessageResponse],
)
def get_conversation(
    project_id: UUID,
    other_user_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return list_project_conversation(
        db,
        project_id,
        other_user_id,
        current_user,
    )


@router.patch(
    "/conversation/{other_user_id}/read",
    response_model=MessageUnreadCountResponse,
)
def mark_conversation_read(
    project_id: UUID,
    other_user_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    updated_count = mark_project_conversation_read(
        db,
        project_id,
        other_user_id,
        current_user,
    )

    return MessageUnreadCountResponse(
        unread_count=updated_count,
    )


@router.get(
    "/{message_id}",
    response_model=MessageResponse,
)
def get_message(
    project_id: UUID,
    message_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return get_project_message(
        db,
        project_id,
        message_id,
        current_user,
    )


@router.patch(
    "/{message_id}/read",
    response_model=MessageResponse,
)
def mark_message_read(
    project_id: UUID,
    message_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return mark_project_message_read(
        db,
        project_id,
        message_id,
        current_user,
    )
