from uuid import UUID

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user, get_db
from app.models.user import User
from app.schemas.consultation import (
    ConsultationCreate,
    ConsultationResponse,
    ConsultationResponseCreate,
    ConsultationUpdate,
)
from app.services.consultation_service import (
    close_project_consultation,
    create_project_consultation,
    get_project_consultation,
    list_project_consultations,
    respond_to_project_consultation,
    update_project_consultation,
)


router = APIRouter(
    prefix="/projects/{project_id}/consultations",
    tags=["Consultations"],
)


@router.post(
    "",
    response_model=ConsultationResponse,
    status_code=201,
)
def create_consultation(
    project_id: UUID,
    data: ConsultationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return create_project_consultation(
        db,
        project_id,
        data,
        current_user,
    )


@router.get(
    "",
    response_model=list[ConsultationResponse],
)
def get_consultations(
    project_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return list_project_consultations(
        db,
        project_id,
        current_user,
    )


@router.get(
    "/{consultation_id}",
    response_model=ConsultationResponse,
)
def get_consultation(
    project_id: UUID,
    consultation_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return get_project_consultation(
        db,
        project_id,
        consultation_id,
        current_user,
    )


@router.patch(
    "/{consultation_id}",
    response_model=ConsultationResponse,
)
def update_consultation(
    project_id: UUID,
    consultation_id: UUID,
    data: ConsultationUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return update_project_consultation(
        db,
        project_id,
        consultation_id,
        data,
        current_user,
    )


@router.post(
    "/{consultation_id}/respond",
    response_model=ConsultationResponse,
)
def respond_to_consultation(
    project_id: UUID,
    consultation_id: UUID,
    data: ConsultationResponseCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return respond_to_project_consultation(
        db,
        project_id,
        consultation_id,
        data,
        current_user,
    )


@router.patch(
    "/{consultation_id}/close",
    response_model=ConsultationResponse,
)
def close_consultation(
    project_id: UUID,
    consultation_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return close_project_consultation(
        db,
        project_id,
        consultation_id,
        current_user,
    )