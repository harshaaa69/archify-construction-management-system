
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.admin_activity_log import AdminActivityLog
from app.models.project import Project, ProjectStatus
from app.models.user import User, UserRole
from app.schemas.admin import (
    AdminActivityLogListResponse,
    AdminActivityLogResponse,
    AdminDashboardResponse,
    AdminProjectListResponse,
    AdminProjectResponse,
    AdminUserListResponse,
    AdminUserResponse,
)


def enum_value(value):
    return str(getattr(value, "value", value))


def to_user_response(user: User) -> AdminUserResponse:
    return AdminUserResponse(
        id=user.id,
        full_name=user.full_name,
        email=user.email,
        phone=user.phone,
        role=enum_value(user.role),
        is_active=user.is_active,
        is_verified=user.is_verified,
        created_at=user.created_at,
    )


def to_project_response(project: Project) -> AdminProjectResponse:
    return AdminProjectResponse(
        id=project.id,
        name=project.name,
        location=project.location,
        project_type=project.project_type,
        status=enum_value(project.status),
        progress_percentage=float(project.progress_percentage or 0),
        budget=float(project.budget or 0),
        actual_cost=float(project.actual_cost or 0),
        client_id=project.client_id,
        created_at=project.created_at,
    )


def get_admin_dashboard(db: Session) -> AdminDashboardResponse:
    total_users = db.scalar(
        select(func.count()).select_from(User)
    ) or 0

    active_users = db.scalar(
        select(func.count())
        .select_from(User)
        .where(User.is_active.is_(True))
    ) or 0

    total_projects = db.scalar(
        select(func.count()).select_from(Project)
    ) or 0

    total_activity_logs = db.scalar(
        select(func.count()).select_from(AdminActivityLog)
    ) or 0

    role_counts = {
        role.value: 0
        for role in UserRole
    }

    for role, count in db.execute(
        select(User.role, func.count(User.id))
        .group_by(User.role)
    ).all():
        role_counts[enum_value(role)] = count

    project_counts = {
        project_status.value: 0
        for project_status in ProjectStatus
    }

    for project_status, count in db.execute(
        select(Project.status, func.count(Project.id))
        .group_by(Project.status)
    ).all():
        project_counts[enum_value(project_status)] = count

    return AdminDashboardResponse(
        total_users=total_users,
        active_users=active_users,
        inactive_users=total_users - active_users,
        users_by_role=role_counts,
        total_projects=total_projects,
        projects_by_status=project_counts,
        total_activity_logs=total_activity_logs,
    )


def list_admin_users(
    db: Session,
    role: UserRole | None,
    limit: int,
    offset: int,
) -> AdminUserListResponse:
    conditions = []

    if role is not None:
        conditions.append(User.role == role)

    count_query = select(func.count()).select_from(User)

    if conditions:
        count_query = count_query.where(*conditions)

    total = db.scalar(count_query) or 0

    query = (
        select(User)
        .order_by(User.created_at.desc(), User.id.desc())
        .limit(limit)
        .offset(offset)
    )

    if conditions:
        query = query.where(*conditions)

    users = db.scalars(query).all()

    return AdminUserListResponse(
        total=total,
        items=[to_user_response(user) for user in users],
    )


def update_admin_user_status(
    db: Session,
    user_id: UUID,
    is_active: bool,
    current_admin: User,
) -> AdminUserResponse:
    user = db.scalar(
        select(User)
        .where(User.id == user_id)
        .with_for_update()
    )

    if user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    if not is_active and user.id == current_admin.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Administrators cannot deactivate their own accounts",
        )

    if user.is_active == is_active:
        return to_user_response(user)

    if not is_active and user.role == UserRole.ADMIN:
        db.execute(
            select(User.id)
            .where(
                User.role == UserRole.ADMIN,
                User.is_active.is_(True),
            )
            .order_by(User.id)
            .with_for_update()
        ).all()

        active_admins = db.scalar(
            select(func.count())
            .select_from(User)
            .where(
                User.role == UserRole.ADMIN,
                User.is_active.is_(True),
            )
        ) or 0

        if active_admins <= 1:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="The last active administrator cannot be deactivated",
            )

    previous_status = user.is_active
    user.is_active = is_active

    activity = AdminActivityLog(
        admin_id=current_admin.id,
        action="user_activated" if is_active else "user_deactivated",
        entity_type="user",
        entity_id=user.id,
        details=(
            f"Account active status changed from "
            f"{previous_status} to {is_active}"
        ),
    )

    db.add(activity)

    try:
        db.commit()
        db.refresh(user)
    except Exception:
        db.rollback()
        raise

    return to_user_response(user)


def list_admin_projects(
    db: Session,
    project_status: ProjectStatus | None,
    limit: int,
    offset: int,
) -> AdminProjectListResponse:
    conditions = []

    if project_status is not None:
        conditions.append(Project.status == project_status)

    count_query = select(func.count()).select_from(Project)

    if conditions:
        count_query = count_query.where(*conditions)

    total = db.scalar(count_query) or 0

    query = (
        select(Project)
        .order_by(Project.created_at.desc(), Project.id.desc())
        .limit(limit)
        .offset(offset)
    )

    if conditions:
        query = query.where(*conditions)

    projects = db.scalars(query).all()

    return AdminProjectListResponse(
        total=total,
        items=[
            to_project_response(project)
            for project in projects
        ],
    )


def list_admin_activity_logs(
    db: Session,
    limit: int,
    offset: int,
) -> AdminActivityLogListResponse:
    total = db.scalar(
        select(func.count()).select_from(AdminActivityLog)
    ) or 0

    logs = db.scalars(
        select(AdminActivityLog)
        .order_by(
            AdminActivityLog.created_at.desc(),
            AdminActivityLog.id.desc(),
        )
        .limit(limit)
        .offset(offset)
    ).all()

    return AdminActivityLogListResponse(
        total=total,
        items=[
            AdminActivityLogResponse.model_validate(log)
            for log in logs
        ],
    )
