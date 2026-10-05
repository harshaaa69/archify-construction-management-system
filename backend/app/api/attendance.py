from uuid import UUID

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user, get_db
from app.models.user import User
from app.schemas.attendance import (
    AttendanceCreate,
    AttendanceResponse,
    AttendanceUpdate,
)
from app.services.attendance_service import (
    create_project_attendance,
    get_project_attendance_record,
    list_project_attendance,
    list_worker_attendance,
    update_project_attendance,
)


router = APIRouter(
    prefix="/projects/{project_id}/attendance",
    tags=["Attendance"],
)


@router.post(
    "",
    response_model=AttendanceResponse,
    status_code=201,
)
def create_attendance(
    project_id: UUID,
    data: AttendanceCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return create_project_attendance(
        db,
        project_id,
        data,
        current_user,
    )


@router.get(
    "",
    response_model=list[AttendanceResponse],
)
def get_attendance(
    project_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return list_project_attendance(
        db,
        project_id,
        current_user,
    )


@router.get(
    "/worker/{worker_id}",
    response_model=list[AttendanceResponse],
)
def get_worker_attendance(
    project_id: UUID,
    worker_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return list_worker_attendance(
        db,
        project_id,
        worker_id,
        current_user,
    )


@router.get(
    "/{attendance_id}",
    response_model=AttendanceResponse,
)
def get_attendance_record(
    project_id: UUID,
    attendance_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return get_project_attendance_record(
        db,
        project_id,
        attendance_id,
        current_user,
    )


@router.patch(
    "/{attendance_id}",
    response_model=AttendanceResponse,
)
def update_attendance(
    project_id: UUID,
    attendance_id: UUID,
    data: AttendanceUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return update_project_attendance(
        db,
        project_id,
        attendance_id,
        data,
        current_user,
    )