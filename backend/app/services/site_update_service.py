
from datetime import date
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.site_update import SiteUpdate
from app.models.user import User, UserRole
from app.repositories.site_update_repository import (
    create_site_update,
    delete_site_update,
    get_milestone_site_updates,
    get_project_site_updates,
    get_site_update_by_id,
    update_site_update,
)
from app.schemas.site_update import (
    SiteUpdateCreate,
    SiteUpdateUpdate,
)
from app.services.milestone_service import get_project_milestone
from app.services.project_service import get_project


CREATE_ROLES = {
    UserRole.ARCHITECT,
    UserRole.CIVIL_ENGINEER,
    UserRole.CONTRACTOR,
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


def validate_update_date(update_date: date) -> None:
    if update_date > date.today():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Site update date cannot be in the future",
        )


def validate_milestone(
    db: Session,
    project_id: UUID,
    milestone_id: UUID | None,
    current_user: User,
) -> None:
    if milestone_id is None:
        return

    get_project_milestone(
        db,
        project_id,
        milestone_id,
        current_user,
    )


def create_project_site_update(
    db: Session,
    project_id: UUID,
    data: SiteUpdateCreate,
    current_user: User,
) -> SiteUpdate:
    project = get_project(
        db,
        project_id,
        current_user,
    )

    if current_user.role not in CREATE_ROLES:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to create site updates",
        )

    validate_update_date(data.update_date)

    validate_milestone(
        db,
        project.id,
        data.milestone_id,
        current_user,
    )

    site_update = SiteUpdate(
        project_id=project.id,
        milestone_id=data.milestone_id,
        title=data.title,
        description=data.description,
        progress_percentage=data.progress_percentage,
        image_url=data.image_url,
        update_date=data.update_date,
        created_by=current_user.id,
    )

    return create_site_update(
        db,
        site_update,
    )


def list_project_site_updates(
    db: Session,
    project_id: UUID,
    current_user: User,
) -> list[SiteUpdate]:
    project = get_project(
        db,
        project_id,
        current_user,
    )

    return get_project_site_updates(
        db,
        project.id,
    )


def list_milestone_site_updates(
    db: Session,
    project_id: UUID,
    milestone_id: UUID,
    current_user: User,
) -> list[SiteUpdate]:
    project = get_project(
        db,
        project_id,
        current_user,
    )

    validate_milestone(
        db,
        project.id,
        milestone_id,
        current_user,
    )

    return get_milestone_site_updates(
        db,
        project.id,
        milestone_id,
    )


def get_project_site_update(
    db: Session,
    project_id: UUID,
    site_update_id: UUID,
    current_user: User,
) -> SiteUpdate:
    project = get_project(
        db,
        project_id,
        current_user,
    )

    site_update = get_site_update_by_id(
        db,
        site_update_id,
    )

    if (
        site_update is None
        or site_update.project_id != project.id
    ):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Site update not found",
        )

    return site_update


def update_project_site_update(
    db: Session,
    project_id: UUID,
    site_update_id: UUID,
    data: SiteUpdateUpdate,
    current_user: User,
) -> SiteUpdate:
    site_update = get_project_site_update(
        db,
        project_id,
        site_update_id,
        current_user,
    )

    if current_user.role not in UPDATE_ROLES:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to update site updates",
        )

    if (
        current_user.role != UserRole.ADMIN
        and current_user.role != UserRole.CIVIL_ENGINEER
        and site_update.created_by != current_user.id
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only edit your own site updates",
        )

    update_data = data.model_dump(
        exclude_unset=True,
    )

    if (
        "update_date" in update_data
        and update_data["update_date"] is not None
    ):
        validate_update_date(
            update_data["update_date"]
        )

    if "milestone_id" in update_data:
        validate_milestone(
            db,
            project_id,
            update_data["milestone_id"],
            current_user,
        )

    for field, value in update_data.items():
        setattr(site_update, field, value)

    return update_site_update(
        db,
        site_update,
    )


def remove_project_site_update(
    db: Session,
    project_id: UUID,
    site_update_id: UUID,
    current_user: User,
) -> None:
    site_update = get_project_site_update(
        db,
        project_id,
        site_update_id,
        current_user,
    )

    if current_user.role not in DELETE_ROLES:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the civil engineer or admin can delete site updates",
        )

    delete_site_update(
        db,
        site_update,
    )
