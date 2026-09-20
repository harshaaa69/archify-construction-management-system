from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.project import Project
from app.models.user import User, UserRole
from app.repositories.project_repository import (
    create_project,
    delete_project,
    get_project_by_id,
    get_projects_for_user,
    update_project,
)
from app.schemas.project import ProjectCreate, ProjectUpdate


def create_new_project(
    db: Session,
    data: ProjectCreate,
    current_user: User,
) -> Project:
    if current_user.role not in [UserRole.CLIENT, UserRole.ADMIN]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only clients and administrators can create projects",
        )

    validate_project_dates(
        data.start_date,
        data.expected_end_date,
    )

    project = Project(
        name=data.name.strip(),
        description=data.description,
        location=data.location.strip(),
        project_type=data.project_type.strip(),
        budget=data.budget,
        start_date=data.start_date,
        expected_end_date=data.expected_end_date,
        client_id=current_user.id,
    )

    return create_project(
        db,
        project,
    )


def list_projects(
    db: Session,
    current_user: User,
) -> list[Project]:
    return get_projects_for_user(
        db,
        current_user,
    )


def get_project(
    db: Session,
    project_id: UUID,
    current_user: User,
) -> Project:
    project = get_project_by_id(
        db,
        project_id,
    )

    if project is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project not found",
        )

    if not has_project_access(project, current_user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have access to this project",
        )

    return project


def edit_project(
    db: Session,
    project_id: UUID,
    data: ProjectUpdate,
    current_user: User,
) -> Project:
    project = get_project(
        db,
        project_id,
        current_user,
    )

    values = data.model_dump(exclude_unset=True)

    restricted_fields = {
        "name",
        "description",
        "location",
        "project_type",
        "budget",
        "start_date",
        "expected_end_date",
        "architect_id",
        "civil_engineer_id",
        "contractor_id",
    }

    if current_user.role not in [UserRole.CLIENT, UserRole.ADMIN]:
        if restricted_fields.intersection(values):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have permission to modify these project details",
            )

    for field, value in values.items():
        setattr(project, field, value)

    validate_project_dates(
        project.start_date,
        project.expected_end_date,
    )

    return update_project(
        db,
        project,
    )


def remove_project(
    db: Session,
    project_id: UUID,
    current_user: User,
) -> None:
    project = get_project(
        db,
        project_id,
        current_user,
    )

    if current_user.role not in [UserRole.CLIENT, UserRole.ADMIN]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to delete this project",
        )

    delete_project(
        db,
        project,
    )


def has_project_access(
    project: Project,
    current_user: User,
) -> bool:
    if current_user.role == UserRole.ADMIN:
        return True

    user_ids = {
        project.client_id,
        project.architect_id,
        project.civil_engineer_id,
        project.contractor_id,
    }

    return current_user.id in user_ids


def validate_project_dates(
    start_date,
    expected_end_date,
) -> None:
    if start_date and expected_end_date:
        if expected_end_date < start_date:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Expected end date cannot be before start date",
            )