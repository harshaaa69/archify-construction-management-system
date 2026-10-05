from uuid import UUID

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user, get_db
from app.models.user import User
from app.schemas.wage import (
    WageCreate,
    WageResponse,
    WageUpdate,
)
from app.services.wage_service import (
    create_project_wage,
    get_project_wage,
    list_project_wages,
    list_worker_wages,
    update_project_wage,
)


router = APIRouter(
    prefix="/projects/{project_id}/wages",
    tags=["Wages"],
)


@router.post(
    "",
    response_model=WageResponse,
    status_code=201,
)
def create_wage(
    project_id: UUID,
    data: WageCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return create_project_wage(
        db,
        project_id,
        data,
        current_user,
    )


@router.get(
    "",
    response_model=list[WageResponse],
)
def get_wages(
    project_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return list_project_wages(
        db,
        project_id,
        current_user,
    )


@router.get(
    "/worker/{worker_id}",
    response_model=list[WageResponse],
)
def get_worker_wages(
    project_id: UUID,
    worker_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return list_worker_wages(
        db,
        project_id,
        worker_id,
        current_user,
    )


@router.get(
    "/{wage_id}",
    response_model=WageResponse,
)
def get_wage(
    project_id: UUID,
    wage_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return get_project_wage(
        db,
        project_id,
        wage_id,
        current_user,
    )


@router.patch(
    "/{wage_id}",
    response_model=WageResponse,
)
def update_wage(
    project_id: UUID,
    wage_id: UUID,
    data: WageUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return update_project_wage(
        db,
        project_id,
        wage_id,
        data,
        current_user,
    )