from uuid import UUID

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user, get_db
from app.models.user import User
from app.schemas.worker import (
    WorkerCreate,
    WorkerResponse,
    WorkerUpdate,
)
from app.services.worker_service import (
    activate_project_worker,
    create_project_worker,
    deactivate_project_worker,
    get_project_worker,
    list_project_workers,
    update_project_worker,
)


router = APIRouter(
    prefix="/projects/{project_id}/workers",
    tags=["Workers"],
)


@router.post(
    "",
    response_model=WorkerResponse,
    status_code=201,
)
def create_worker(
    project_id: UUID,
    data: WorkerCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return create_project_worker(
        db,
        project_id,
        data,
        current_user,
    )


@router.get(
    "",
    response_model=list[WorkerResponse],
)
def get_workers(
    project_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return list_project_workers(
        db,
        project_id,
        current_user,
    )


@router.get(
    "/{worker_id}",
    response_model=WorkerResponse,
)
def get_worker(
    project_id: UUID,
    worker_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return get_project_worker(
        db,
        project_id,
        worker_id,
        current_user,
    )


@router.patch(
    "/{worker_id}",
    response_model=WorkerResponse,
)
def update_worker(
    project_id: UUID,
    worker_id: UUID,
    data: WorkerUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return update_project_worker(
        db,
        project_id,
        worker_id,
        data,
        current_user,
    )


@router.patch(
    "/{worker_id}/deactivate",
    response_model=WorkerResponse,
)
def deactivate_worker(
    project_id: UUID,
    worker_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return deactivate_project_worker(
        db,
        project_id,
        worker_id,
        current_user,
    )


@router.patch(
    "/{worker_id}/activate",
    response_model=WorkerResponse,
)
def activate_worker(
    project_id: UUID,
    worker_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return activate_project_worker(
        db,
        project_id,
        worker_id,
        current_user,
    )