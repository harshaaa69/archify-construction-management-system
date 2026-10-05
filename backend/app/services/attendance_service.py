from datetime import date
from decimal import Decimal
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.attendance import Attendance, AttendanceStatus
from app.models.user import User, UserRole
from app.models.worker import WorkerStatus
from app.repositories.attendance_repository import (
    create_attendance,
    get_attendance_by_id,
    get_project_attendance,
    get_worker_attendance,
    get_worker_attendance_for_date,
    update_attendance,
)
from app.schemas.attendance import AttendanceCreate, AttendanceUpdate
from app.services.project_service import get_project
from app.services.worker_service import get_project_worker


MANAGE_ROLES = {
    UserRole.CIVIL_ENGINEER,
    UserRole.CONTRACTOR,
    UserRole.ADMIN,
}


def get_work_units(
    attendance_status: AttendanceStatus,
) -> Decimal:
    if attendance_status == AttendanceStatus.PRESENT:
        return Decimal("1.00")

    if attendance_status == AttendanceStatus.HALF_DAY:
        return Decimal("0.50")

    return Decimal("0.00")


def create_project_attendance(
    db: Session,
    project_id: UUID,
    data: AttendanceCreate,
    current_user: User,
) -> Attendance:
    project = get_project(
        db,
        project_id,
        current_user,
    )

    if current_user.role not in MANAGE_ROLES:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to mark attendance",
        )

    worker = get_project_worker(
        db,
        project.id,
        data.worker_id,
        current_user,
    )

    if worker.status != WorkerStatus.ACTIVE:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Attendance cannot be marked for an inactive worker",
        )

    if data.attendance_date < worker.joining_date:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Attendance date cannot be earlier than worker joining date",
        )

    if data.attendance_date > date.today():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Attendance cannot be marked for a future date",
        )

    existing_attendance = get_worker_attendance_for_date(
        db,
        worker.id,
        data.attendance_date,
    )

    if existing_attendance is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Attendance has already been marked for this worker on this date",
        )

    attendance = Attendance(
        project_id=project.id,
        worker_id=worker.id,
        attendance_date=data.attendance_date,
        status=data.status,
        work_units=get_work_units(data.status),
        remarks=data.remarks,
        marked_by=current_user.id,
    )

    return create_attendance(
        db,
        attendance,
    )


def list_project_attendance(
    db: Session,
    project_id: UUID,
    current_user: User,
) -> list[Attendance]:
    project = get_project(
        db,
        project_id,
        current_user,
    )

    return get_project_attendance(
        db,
        project.id,
    )


def list_worker_attendance(
    db: Session,
    project_id: UUID,
    worker_id: UUID,
    current_user: User,
) -> list[Attendance]:
    project = get_project(
        db,
        project_id,
        current_user,
    )

    worker = get_project_worker(
        db,
        project.id,
        worker_id,
        current_user,
    )

    return get_worker_attendance(
        db,
        project.id,
        worker.id,
    )


def get_project_attendance_record(
    db: Session,
    project_id: UUID,
    attendance_id: UUID,
    current_user: User,
) -> Attendance:
    project = get_project(
        db,
        project_id,
        current_user,
    )

    attendance = get_attendance_by_id(
        db,
        attendance_id,
    )

    if (
        attendance is None
        or attendance.project_id != project.id
    ):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Attendance record not found",
        )

    return attendance


def update_project_attendance(
    db: Session,
    project_id: UUID,
    attendance_id: UUID,
    data: AttendanceUpdate,
    current_user: User,
) -> Attendance:
    attendance = get_project_attendance_record(
        db,
        project_id,
        attendance_id,
        current_user,
    )

    if current_user.role not in MANAGE_ROLES:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to update attendance",
        )

    update_data = data.model_dump(
        exclude_unset=True,
    )

    if "status" in update_data:
        attendance.status = update_data["status"]
        attendance.work_units = get_work_units(
            update_data["status"],
        )

    if "remarks" in update_data:
        attendance.remarks = update_data["remarks"]

    return update_attendance(
        db,
        attendance,
    )