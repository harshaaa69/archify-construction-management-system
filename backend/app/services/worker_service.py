from datetime import date
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.user import User, UserRole
from app.models.worker import Worker, WorkerStatus
from app.repositories.worker_repository import (
    create_worker,
    get_project_workers,
    get_worker_by_id,
    update_worker,
)
from app.schemas.worker import WorkerCreate, WorkerUpdate
from app.services.project_service import get_project


CREATE_ROLES = {
    UserRole.CIVIL_ENGINEER,
    UserRole.CONTRACTOR,
    UserRole.ADMIN,
}

UPDATE_ROLES = {
    UserRole.CIVIL_ENGINEER,
    UserRole.CONTRACTOR,
    UserRole.ADMIN,
}

STATUS_UPDATE_ROLES = {
    UserRole.CIVIL_ENGINEER,
    UserRole.ADMIN,
}


def create_project_worker(
    db: Session,
    project_id: UUID,
    data: WorkerCreate,
    current_user: User,
) -> Worker:
    project = get_project(
        db,
        project_id,
        current_user,
    )

    if current_user.role not in CREATE_ROLES:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to create workers",
        )

    joining_date = data.joining_date or date.today()

    worker = Worker(
        project_id=project.id,
        full_name=data.full_name,
        phone_number=data.phone_number,
        worker_type=data.worker_type,
        address=data.address,
        daily_wage=data.daily_wage,
        joining_date=joining_date,
        status=WorkerStatus.ACTIVE,
        created_by=current_user.id,
    )

    return create_worker(
        db,
        worker,
    )


def list_project_workers(
    db: Session,
    project_id: UUID,
    current_user: User,
) -> list[Worker]:
    project = get_project(
        db,
        project_id,
        current_user,
    )

    return get_project_workers(
        db,
        project.id,
    )


def get_project_worker(
    db: Session,
    project_id: UUID,
    worker_id: UUID,
    current_user: User,
) -> Worker:
    project = get_project(
        db,
        project_id,
        current_user,
    )

    worker = get_worker_by_id(
        db,
        worker_id,
    )

    if (
        worker is None
        or worker.project_id != project.id
    ):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Worker not found",
        )

    return worker


def update_project_worker(
    db: Session,
    project_id: UUID,
    worker_id: UUID,
    data: WorkerUpdate,
    current_user: User,
) -> Worker:
    worker = get_project_worker(
        db,
        project_id,
        worker_id,
        current_user,
    )

    if current_user.role not in UPDATE_ROLES:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to update workers",
        )

    update_data = data.model_dump(
        exclude_unset=True,
    )

    if "status" in update_data:
        if current_user.role not in STATUS_UPDATE_ROLES:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have permission to change worker status",
            )

        worker.status = update_data["status"]

    if "full_name" in update_data:
        worker.full_name = update_data["full_name"]

    if "phone_number" in update_data:
        worker.phone_number = update_data["phone_number"]

    if "worker_type" in update_data:
        worker.worker_type = update_data["worker_type"]

    if "address" in update_data:
        worker.address = update_data["address"]

    if "daily_wage" in update_data:
        worker.daily_wage = update_data["daily_wage"]

    if "joining_date" in update_data:
        worker.joining_date = update_data["joining_date"]

    return update_worker(
        db,
        worker,
    )


def deactivate_project_worker(
    db: Session,
    project_id: UUID,
    worker_id: UUID,
    current_user: User,
) -> Worker:
    worker = get_project_worker(
        db,
        project_id,
        worker_id,
        current_user,
    )

    if current_user.role not in STATUS_UPDATE_ROLES:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to deactivate workers",
        )

    if worker.status == WorkerStatus.INACTIVE:
        return worker

    worker.status = WorkerStatus.INACTIVE

    return update_worker(
        db,
        worker,
    )


def activate_project_worker(
    db: Session,
    project_id: UUID,
    worker_id: UUID,
    current_user: User,
) -> Worker:
    worker = get_project_worker(
        db,
        project_id,
        worker_id,
        current_user,
    )

    if current_user.role not in STATUS_UPDATE_ROLES:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to activate workers",
        )

    if worker.status == WorkerStatus.ACTIVE:
        return worker

    worker.status = WorkerStatus.ACTIVE

    return update_worker(
        db,
        worker,
    )