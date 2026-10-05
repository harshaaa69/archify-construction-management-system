from datetime import datetime, timezone
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.milestone import (
    Milestone,
    MilestoneStatus,
)
from app.models.notification import NotificationType
from app.models.user import User, UserRole
from app.repositories.milestone_repository import (
    create_milestone,
    delete_milestone,
    get_milestone_by_id,
    get_project_milestones,
    update_milestone,
)
from app.schemas.milestone import (
    MilestoneCreate,
    MilestoneUpdate,
)
from app.schemas.notification import NotificationCreate
from app.services.notification_service import create_user_notification
from app.services.project_service import get_project


CREATE_ROLES = {
    UserRole.CIVIL_ENGINEER,
    UserRole.ADMIN,
}

UPDATE_ROLES = {
    UserRole.ARCHITECT,
    UserRole.CIVIL_ENGINEER,
    UserRole.CONTRACTOR,
    UserRole.ADMIN,
}

DELETE_ROLES = {
    UserRole.CIVIL_ENGINEER,
    UserRole.ADMIN,
}


def send_milestone_notifications(
    db: Session,
    project,
    milestone: Milestone,
    current_user: User,
    notification_title: str,
    notification_message: str,
    include_client: bool = True,
    include_architect: bool = True,
    include_contractor: bool = True,
) -> None:
    possible_recipient_ids = []

    if include_client:
        possible_recipient_ids.append(
            project.client_id,
        )

    if include_architect:
        possible_recipient_ids.append(
            project.architect_id,
        )

    if include_contractor:
        possible_recipient_ids.append(
            project.contractor_id,
        )

    recipient_ids = {
        recipient_id
        for recipient_id in possible_recipient_ids
        if (
            recipient_id is not None
            and recipient_id != current_user.id
        )
    }

    for recipient_id in recipient_ids:
        create_user_notification(
            db,
            NotificationCreate(
                user_id=recipient_id,
                project_id=project.id,
                type=NotificationType.MILESTONE,
                title=notification_title,
                message=notification_message,
                related_entity_id=milestone.id,
            ),
        )


def create_project_milestone(
    db: Session,
    project_id: UUID,
    data: MilestoneCreate,
    current_user: User,
) -> Milestone:
    project = get_project(
        db,
        project_id,
        current_user,
    )

    if current_user.role not in CREATE_ROLES:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to create milestones",
        )

    milestone = Milestone(
        project_id=project.id,
        title=data.title.strip(),
        description=data.description,
        priority=data.priority,
        start_date=data.start_date,
        due_date=data.due_date,
        created_by=current_user.id,
    )

    milestone = create_milestone(
        db,
        milestone,
    )

    send_milestone_notifications(
        db,
        project,
        milestone,
        current_user,
        "New project milestone",
        f'A new milestone "{milestone.title}" has been added to the project.',
    )

    return milestone


def list_project_milestones(
    db: Session,
    project_id: UUID,
    current_user: User,
) -> list[Milestone]:
    project = get_project(
        db,
        project_id,
        current_user,
    )

    return get_project_milestones(
        db,
        project.id,
    )


def get_project_milestone(
    db: Session,
    project_id: UUID,
    milestone_id: UUID,
    current_user: User,
) -> Milestone:
    project = get_project(
        db,
        project_id,
        current_user,
    )

    milestone = get_milestone_by_id(
        db,
        milestone_id,
    )

    if (
        milestone is None
        or milestone.project_id != project.id
    ):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Milestone not found",
        )

    return milestone


def update_project_milestone(
    db: Session,
    project_id: UUID,
    milestone_id: UUID,
    data: MilestoneUpdate,
    current_user: User,
) -> Milestone:
    project = get_project(
        db,
        project_id,
        current_user,
    )

    milestone = get_project_milestone(
        db,
        project_id,
        milestone_id,
        current_user,
    )

    if current_user.role not in UPDATE_ROLES:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to update milestones",
        )

    previous_status = milestone.status

    update_data = data.model_dump(
        exclude_unset=True,
    )

    new_start_date = update_data.get(
        "start_date",
        milestone.start_date,
    )

    new_due_date = update_data.get(
        "due_date",
        milestone.due_date,
    )

    if (
        new_start_date is not None
        and new_due_date is not None
        and new_due_date < new_start_date
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Due date cannot be earlier than start date",
        )

    if "title" in update_data:
        milestone.title = update_data[
            "title"
        ].strip()

    if "description" in update_data:
        milestone.description = update_data[
            "description"
        ]

    if "priority" in update_data:
        milestone.priority = update_data[
            "priority"
        ]

    if "start_date" in update_data:
        milestone.start_date = update_data[
            "start_date"
        ]

    if "due_date" in update_data:
        milestone.due_date = update_data[
            "due_date"
        ]

    if "progress_percentage" in update_data:
        progress = update_data[
            "progress_percentage"
        ]

        milestone.progress_percentage = progress

        if progress == 100:
            milestone.status = (
                MilestoneStatus.COMPLETED
            )
            milestone.completed_at = datetime.now(
                timezone.utc,
            )

        elif progress > 0:
            if milestone.status in {
                MilestoneStatus.NOT_STARTED,
                MilestoneStatus.COMPLETED,
            }:
                milestone.status = (
                    MilestoneStatus.IN_PROGRESS
                )

            milestone.completed_at = None

        else:
            if (
                milestone.status
                != MilestoneStatus.ON_HOLD
            ):
                milestone.status = (
                    MilestoneStatus.NOT_STARTED
                )

            milestone.completed_at = None

    if "status" in update_data:
        new_status = update_data["status"]

        milestone.status = new_status

        if new_status == MilestoneStatus.COMPLETED:
            milestone.progress_percentage = 100
            milestone.completed_at = datetime.now(
                timezone.utc,
            )

        elif (
            new_status
            == MilestoneStatus.NOT_STARTED
        ):
            milestone.progress_percentage = 0
            milestone.completed_at = None

        else:
            if milestone.progress_percentage == 100:
                milestone.progress_percentage = 99

            milestone.completed_at = None

    milestone = update_milestone(
        db,
        milestone,
    )

    if milestone.status != previous_status:
        if (
            milestone.status
            == MilestoneStatus.IN_PROGRESS
        ):
            send_milestone_notifications(
                db,
                project,
                milestone,
                current_user,
                "Milestone started",
                f'The milestone "{milestone.title}" is now in progress.',
                include_client=True,
                include_architect=False,
                include_contractor=False,
            )

        elif (
            milestone.status
            == MilestoneStatus.ON_HOLD
        ):
            send_milestone_notifications(
                db,
                project,
                milestone,
                current_user,
                "Milestone placed on hold",
                f'The milestone "{milestone.title}" has been placed on hold.',
            )

        elif (
            milestone.status
            == MilestoneStatus.COMPLETED
        ):
            send_milestone_notifications(
                db,
                project,
                milestone,
                current_user,
                "Milestone completed",
                f'The milestone "{milestone.title}" has been completed.',
            )

    return milestone


def remove_project_milestone(
    db: Session,
    project_id: UUID,
    milestone_id: UUID,
    current_user: User,
) -> None:
    milestone = get_project_milestone(
        db,
        project_id,
        milestone_id,
        current_user,
    )

    if current_user.role not in DELETE_ROLES:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to delete milestones",
        )

    delete_milestone(
        db,
        milestone,
    )