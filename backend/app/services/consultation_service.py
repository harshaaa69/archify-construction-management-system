from datetime import datetime, timezone
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.consultation import (
    Consultation,
    ConsultationStatus,
)
from app.models.notification import NotificationType
from app.models.user import User, UserRole
from app.repositories.consultation_repository import (
    create_consultation,
    get_consultation_by_id,
    get_project_consultations,
    update_consultation,
)
from app.repositories.user_repository import get_user_by_id
from app.schemas.consultation import (
    ConsultationCreate,
    ConsultationResponseCreate,
    ConsultationUpdate,
)
from app.schemas.notification import NotificationCreate
from app.services.notification_service import create_user_notification
from app.services.project_service import get_project


CREATE_ROLES = {
    UserRole.CLIENT,
    UserRole.ARCHITECT,
    UserRole.CIVIL_ENGINEER,
    UserRole.CONTRACTOR,
    UserRole.ADMIN,
}

RESPOND_ROLES = {
    UserRole.ARCHITECT,
    UserRole.CIVIL_ENGINEER,
    UserRole.CONTRACTOR,
    UserRole.ADMIN,
}

MANAGE_ROLES = {
    UserRole.CIVIL_ENGINEER,
    UserRole.ADMIN,
}


def validate_assigned_user(
    db: Session,
    project,
    assigned_to: UUID | None,
) -> None:
    if assigned_to is None:
        return

    assigned_user = get_user_by_id(
        db,
        assigned_to,
    )

    if assigned_user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Assigned user not found",
        )

    allowed_user_ids = {
        project.client_id,
        project.architect_id,
        project.civil_engineer_id,
        project.contractor_id,
    }

    if assigned_user.id not in allowed_user_ids:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Assigned user is not part of this project",
        )


def create_project_consultation(
    db: Session,
    project_id: UUID,
    data: ConsultationCreate,
    current_user: User,
) -> Consultation:
    project = get_project(
        db,
        project_id,
        current_user,
    )

    if current_user.role not in CREATE_ROLES:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to create consultations",
        )

    validate_assigned_user(
        db,
        project,
        data.assigned_to,
    )

    consultation = Consultation(
        project_id=project.id,
        created_by=current_user.id,
        assigned_to=data.assigned_to,
        subject=data.subject,
        description=data.description,
        priority=data.priority,
        status=ConsultationStatus.OPEN,
    )

    consultation = create_consultation(
        db,
        consultation,
    )

    if (
        consultation.assigned_to is not None
        and consultation.assigned_to != current_user.id
    ):
        create_user_notification(
            db,
            NotificationCreate(
                user_id=consultation.assigned_to,
                project_id=project.id,
                type=NotificationType.CONSULTATION,
                title="New consultation assigned",
                message=f'You have been assigned a consultation: "{consultation.subject}".',
                related_entity_id=consultation.id,
            ),
        )

    return consultation


def list_project_consultations(
    db: Session,
    project_id: UUID,
    current_user: User,
) -> list[Consultation]:
    project = get_project(
        db,
        project_id,
        current_user,
    )

    return get_project_consultations(
        db,
        project.id,
    )


def get_project_consultation(
    db: Session,
    project_id: UUID,
    consultation_id: UUID,
    current_user: User,
) -> Consultation:
    project = get_project(
        db,
        project_id,
        current_user,
    )

    consultation = get_consultation_by_id(
        db,
        consultation_id,
    )

    if (
        consultation is None
        or consultation.project_id != project.id
    ):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Consultation not found",
        )

    return consultation


def update_project_consultation(
    db: Session,
    project_id: UUID,
    consultation_id: UUID,
    data: ConsultationUpdate,
    current_user: User,
) -> Consultation:
    project = get_project(
        db,
        project_id,
        current_user,
    )

    consultation = get_project_consultation(
        db,
        project_id,
        consultation_id,
        current_user,
    )

    update_data = data.model_dump(
        exclude_unset=True,
    )

    if current_user.role == UserRole.ADMIN:
        pass
    elif current_user.role == UserRole.CIVIL_ENGINEER:
        pass
    elif consultation.created_by != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to update this consultation",
        )

    previous_assigned_to = consultation.assigned_to

    if "assigned_to" in update_data:
        validate_assigned_user(
            db,
            project,
            update_data["assigned_to"],
        )

        consultation.assigned_to = update_data[
            "assigned_to"
        ]

    if "subject" in update_data:
        consultation.subject = update_data["subject"]

    if "description" in update_data:
        consultation.description = update_data[
            "description"
        ]

    if "priority" in update_data:
        consultation.priority = update_data[
            "priority"
        ]

    if "status" in update_data:
        if current_user.role not in MANAGE_ROLES:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have permission to change consultation status",
            )

        consultation.status = update_data["status"]

    consultation = update_consultation(
        db,
        consultation,
    )

    if (
        "assigned_to" in update_data
        and consultation.assigned_to is not None
        and consultation.assigned_to != previous_assigned_to
        and consultation.assigned_to != current_user.id
    ):
        create_user_notification(
            db,
            NotificationCreate(
                user_id=consultation.assigned_to,
                project_id=project.id,
                type=NotificationType.CONSULTATION,
                title="Consultation assigned to you",
                message=f'You have been assigned the consultation: "{consultation.subject}".',
                related_entity_id=consultation.id,
            ),
        )

    return consultation


def respond_to_project_consultation(
    db: Session,
    project_id: UUID,
    consultation_id: UUID,
    data: ConsultationResponseCreate,
    current_user: User,
) -> Consultation:
    consultation = get_project_consultation(
        db,
        project_id,
        consultation_id,
        current_user,
    )

    if current_user.role not in RESPOND_ROLES:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to respond to consultations",
        )

    if (
        consultation.assigned_to is not None
        and consultation.assigned_to != current_user.id
        and current_user.role != UserRole.ADMIN
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This consultation is assigned to another user",
        )

    if consultation.status == ConsultationStatus.CLOSED:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Closed consultations cannot receive responses",
        )

    consultation.response = data.response
    consultation.responded_by = current_user.id
    consultation.responded_at = datetime.now(
        timezone.utc,
    )
    consultation.status = ConsultationStatus.RESOLVED

    consultation = update_consultation(
        db,
        consultation,
    )

    if consultation.created_by != current_user.id:
        create_user_notification(
            db,
            NotificationCreate(
                user_id=consultation.created_by,
                project_id=consultation.project_id,
                type=NotificationType.CONSULTATION,
                title="Consultation response received",
                message=f'Your consultation "{consultation.subject}" has received a response.',
                related_entity_id=consultation.id,
            ),
        )

    return consultation


def close_project_consultation(
    db: Session,
    project_id: UUID,
    consultation_id: UUID,
    current_user: User,
) -> Consultation:
    consultation = get_project_consultation(
        db,
        project_id,
        consultation_id,
        current_user,
    )

    can_close = (
        current_user.role == UserRole.ADMIN
        or consultation.created_by == current_user.id
    )

    if not can_close:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to close this consultation",
        )

    if consultation.status != ConsultationStatus.RESOLVED:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only resolved consultations can be closed",
        )

    consultation.status = ConsultationStatus.CLOSED

    consultation = update_consultation(
        db,
        consultation,
    )

    if (
        consultation.responded_by is not None
        and consultation.responded_by != current_user.id
    ):
        create_user_notification(
            db,
            NotificationCreate(
                user_id=consultation.responded_by,
                project_id=consultation.project_id,
                type=NotificationType.CONSULTATION,
                title="Consultation closed",
                message=f'The consultation "{consultation.subject}" has been closed.',
                related_entity_id=consultation.id,
            ),
        )

    return consultation