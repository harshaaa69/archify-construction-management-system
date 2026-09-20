from uuid import UUID

from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.models.project import Project
from app.models.user import User, UserRole


def create_project(
    db: Session,
    project: Project,
) -> Project:
    db.add(project)
    db.commit()
    db.refresh(project)

    return project


def get_project_by_id(
    db: Session,
    project_id: UUID,
) -> Project | None:
    return db.get(Project, project_id)


def get_projects_for_user(
    db: Session,
    user: User,
) -> list[Project]:
    statement = select(Project).order_by(Project.created_at.desc())

    if user.role == UserRole.CLIENT:
        statement = statement.where(Project.client_id == user.id)

    elif user.role == UserRole.ARCHITECT:
        statement = statement.where(Project.architect_id == user.id)

    elif user.role == UserRole.CIVIL_ENGINEER:
        statement = statement.where(Project.civil_engineer_id == user.id)

    elif user.role == UserRole.CONTRACTOR:
        statement = statement.where(Project.contractor_id == user.id)

    elif user.role == UserRole.WORKER:
        statement = statement.where(
            or_(
                Project.client_id == user.id,
                Project.architect_id == user.id,
                Project.civil_engineer_id == user.id,
                Project.contractor_id == user.id,
            )
        )

    return list(db.scalars(statement).all())


def update_project(
    db: Session,
    project: Project,
) -> Project:
    db.add(project)
    db.commit()
    db.refresh(project)

    return project


def delete_project(
    db: Session,
    project: Project,
) -> None:
    db.delete(project)
    db.commit()