from datetime import date
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.attendance import Attendance


def create_attendance(
    db: Session,
    attendance: Attendance,
) -> Attendance:
    db.add(attendance)
    db.commit()
    db.refresh(attendance)

    return attendance


def get_attendance_by_id(
    db: Session,
    attendance_id: UUID,
) -> Attendance | None:
    return db.get(Attendance, attendance_id)


def get_worker_attendance_for_date(
    db: Session,
    worker_id: UUID,
    attendance_date: date,
) -> Attendance | None:
    statement = select(Attendance).where(
        Attendance.worker_id == worker_id,
        Attendance.attendance_date == attendance_date,
    )

    return db.scalar(statement)


def get_project_attendance(
    db: Session,
    project_id: UUID,
) -> list[Attendance]:
    statement = (
        select(Attendance)
        .where(Attendance.project_id == project_id)
        .order_by(
            Attendance.attendance_date.desc(),
            Attendance.created_at.desc(),
        )
    )

    return list(db.scalars(statement).all())


def get_worker_attendance(
    db: Session,
    project_id: UUID,
    worker_id: UUID,
) -> list[Attendance]:
    statement = (
        select(Attendance)
        .where(
            Attendance.project_id == project_id,
            Attendance.worker_id == worker_id,
        )
        .order_by(
            Attendance.attendance_date.desc(),
        )
    )

    return list(db.scalars(statement).all())


def update_attendance(
    db: Session,
    attendance: Attendance,
) -> Attendance:
    db.add(attendance)
    db.commit()
    db.refresh(attendance)

    return attendance