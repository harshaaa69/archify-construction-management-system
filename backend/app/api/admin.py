
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user, get_db
from app.models.project import ProjectStatus
from app.models.user import User, UserRole
from app.schemas.admin import (
    AdminActivityLogListResponse,
    AdminDashboardResponse,
    AdminProjectListResponse,
    AdminUserListResponse,
    AdminUserResponse,
    AdminUserStatusRequest,
)
from app.services.admin_service import (
    get_admin_dashboard,
    list_admin_activity_logs,
    list_admin_projects,
    list_admin_users,
    update_admin_user_status,
)


router = APIRouter(
    prefix="/admin",
    tags=["Admin & Activity Monitoring"],
)


def require_admin(
    current_user: User = Depends(get_current_user),
) -> User:
    if current_user.role != UserRole.ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Administrator access required",
        )

    if not current_user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Administrator account is inactive",
        )

    return current_user


@router.get(
    "/dashboard",
    response_model=AdminDashboardResponse,
)
def admin_dashboard(
    db: Session = Depends(get_db),
    current_admin: User = Depends(require_admin),
):
    return get_admin_dashboard(db)


@router.get(
    "/users",
    response_model=AdminUserListResponse,
)
def get_users(
    role: UserRole | None = None,
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    current_admin: User = Depends(require_admin),
):
    return list_admin_users(db, role, limit, offset)


@router.patch(
    "/users/{user_id}/status",
    response_model=AdminUserResponse,
)
def update_user_status(
    user_id: UUID,
    data: AdminUserStatusRequest,
    db: Session = Depends(get_db),
    current_admin: User = Depends(require_admin),
):
    return update_admin_user_status(
        db,
        user_id,
        data.is_active,
        current_admin,
    )


@router.get(
    "/projects",
    response_model=AdminProjectListResponse,
)
def get_projects(
    project_status: ProjectStatus | None = Query(
        default=None,
        alias="status",
    ),
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    current_admin: User = Depends(require_admin),
):
    return list_admin_projects(
        db,
        project_status,
        limit,
        offset,
    )


@router.get(
    "/activity-logs",
    response_model=AdminActivityLogListResponse,
)
def get_activity_logs(
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    current_admin: User = Depends(require_admin),
):
    return list_admin_activity_logs(
        db,
        limit,
        offset,
    )
