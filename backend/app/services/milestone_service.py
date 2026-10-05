from datetime import datetime, timezone
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.milestone import (
    Milestone,
    MilestoneStatus,
)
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

    return create_milestone(
        db,
        milestone,
    )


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
        milestone.title = update_data["title"].strip()

    if "description" in update_data:
        milestone.description = update_data["description"]

    if "priority" in update_data:
        milestone.priority = update_data["priority"]

    if "start_date" in update_data:
        milestone.start_date = update_data["start_date"]

    if "due_date" in update_data:
        milestone.due_date = update_data["due_date"]

    if "progress_percentage" in update_data:
        progress = update_data["progress_percentage"]

        milestone.progress_percentage = progress

        if progress == 100:
            milestone.status = MilestoneStatus.COMPLETED
            milestone.completed_at = datetime.now(
                timezone.utc,
            )

        elif progress > 0:
            if milestone.status in {
                MilestoneStatus.NOT_STARTED,
                MilestoneStatus.COMPLETED,
            }:
                milestone.status = MilestoneStatus.IN_PROGRESS

            milestone.completed_at = None

        else:
            if milestone.status != MilestoneStatus.ON_HOLD:
                milestone.status = MilestoneStatus.NOT_STARTED

            milestone.completed_at = None

    if "status" in update_data:
        new_status = update_data["status"]

        milestone.status = new_status

        if new_status == MilestoneStatus.COMPLETED:
            milestone.progress_percentage = 100
            milestone.completed_at = datetime.now(
                timezone.utc,
            )

        elif new_status == MilestoneStatus.NOT_STARTED:
            milestone.progress_percentage = 0
            milestone.completed_at = None

        else:
            if milestone.progress_percentage == 100:
                milestone.progress_percentage = 99

            milestone.completed_at = None

    return update_milestone(
        db,
        milestone,
    )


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