from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user, get_db
from app.models.attendance import Attendance
from app.models.project import Project
from app.models.user import User, UserRole
from app.models.wage import Wage
from app.models.worker import Worker
from app.schemas.attendance import AttendanceResponse
from app.schemas.wage import WageResponse
from app.schemas.worker import WorkerResponse


router = APIRouter(
    prefix="/worker",
    tags=["Worker Workspace"],
)


class WorkerAccountLink(BaseModel):
    user_id: UUID


class WorkerProjectSummary(BaseModel):
    id: UUID
    name: str
    location: str
    status: str
    progress_percentage: float


class WorkerAssignmentSummary(BaseModel):
    worker: WorkerResponse
    project: WorkerProjectSummary
    attendance: list[AttendanceResponse]
    wages: list[WageResponse]


class WorkerOverviewResponse(BaseModel):
    assignments: list[WorkerAssignmentSummary]


@router.get(
    "/me/overview",
    response_model=WorkerOverviewResponse,
)
def get_my_worker_overview(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role != UserRole.WORKER:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Worker access required",
        )

    workers = db.scalars(
        select(Worker)
        .where(Worker.user_id == current_user.id)
        .order_by(Worker.joining_date.desc(), Worker.id)
    ).all()

    assignments = []

    for worker in workers:
        project = db.get(Project, worker.project_id)

        if project is None:
            continue

        attendance = db.scalars(
            select(Attendance)
            .where(
                Attendance.project_id == project.id,
                Attendance.worker_id == worker.id,
            )
            .order_by(Attendance.attendance_date.desc())
        ).all()

        wages = db.scalars(
            select(Wage)
            .where(
                Wage.project_id == project.id,
                Wage.worker_id == worker.id,
            )
            .order_by(Wage.period_end.desc())
        ).all()

        project_status = project.status

        if hasattr(project_status, "value"):
            project_status = project_status.value

        assignments.append(
            WorkerAssignmentSummary(
                worker=WorkerResponse.model_validate(worker),
                project=WorkerProjectSummary(
                    id=project.id,
                    name=project.name,
                    location=project.location,
                    status=str(project_status),
                    progress_percentage=float(
                        project.progress_percentage
                    ),
                ),
                attendance=[
                    AttendanceResponse.model_validate(item)
                    for item in attendance
                ],
                wages=[
                    WageResponse.model_validate(item)
                    for item in wages
                ],
            )
        )

    return WorkerOverviewResponse(
        assignments=assignments,
    )


@router.patch(
    "/links/{worker_id}",
    response_model=WorkerResponse,
)
def link_worker_account(
    worker_id: UUID,
    data: WorkerAccountLink,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role != UserRole.ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Administrator access required",
        )

    worker = db.get(Worker, worker_id)

    if worker is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Worker not found",
        )

    account = db.get(User, data.user_id)

    if account is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User account not found",
        )

    if account.role != UserRole.WORKER:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Selected account must have the worker role",
        )

    if not account.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Selected account is inactive",
        )

    if worker.user_id is not None and worker.user_id != account.id:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Worker is already linked to another account",
        )

    existing = db.scalar(
        select(Worker.id).where(
            Worker.project_id == worker.project_id,
            Worker.user_id == account.id,
            Worker.id != worker.id,
        )
    )

    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Account is already linked within this project",
        )

    worker.user_id = account.id

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Unable to link worker account",
        )

    db.refresh(worker)

    return worker