
from uuid import UUID

from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user, get_db
from app.models.user import User
from app.schemas.material_usage import (
    MaterialUsageCreate,
    MaterialUsageResponse,
    MaterialUsageUpdate,
)
from app.services.material_usage_service import (
    create_project_material_usage,
    get_project_material_usage_record,
    list_material_usage_history,
    list_milestone_usage,
    list_project_material_usage,
    remove_project_material_usage,
    update_project_material_usage,
)


router = APIRouter(
    prefix="/projects/{project_id}/material-usage",
    tags=["Material Usage"],
)


@router.post(
    "",
    response_model=MaterialUsageResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_usage(
    project_id: UUID,
    data: MaterialUsageCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return create_project_material_usage(
        db,
        project_id,
        data,
        current_user,
    )


@router.get(
    "",
    response_model=list[MaterialUsageResponse],
)
def get_project_usage(
    project_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return list_project_material_usage(
        db,
        project_id,
        current_user,
    )


@router.get(
    "/material/{material_id}",
    response_model=list[MaterialUsageResponse],
)
def get_material_history(
    project_id: UUID,
    material_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return list_material_usage_history(
        db,
        project_id,
        material_id,
        current_user,
    )


@router.get(
    "/milestone/{milestone_id}",
    response_model=list[MaterialUsageResponse],
)
def get_usage_by_milestone(
    project_id: UUID,
    milestone_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return list_milestone_usage(
        db,
        project_id,
        milestone_id,
        current_user,
    )


@router.get(
    "/{material_usage_id}",
    response_model=MaterialUsageResponse,
)
def get_usage_record(
    project_id: UUID,
    material_usage_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return get_project_material_usage_record(
        db,
        project_id,
        material_usage_id,
        current_user,
    )


@router.patch(
    "/{material_usage_id}",
    response_model=MaterialUsageResponse,
)
def update_usage(
    project_id: UUID,
    material_usage_id: UUID,
    data: MaterialUsageUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return update_project_material_usage(
        db,
        project_id,
        material_usage_id,
        data,
        current_user,
    )


@router.delete(
    "/{material_usage_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_usage(
    project_id: UUID,
    material_usage_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    remove_project_material_usage(
        db,
        project_id,
        material_usage_id,
        current_user,
    )

    return Response(status_code=status.HTTP_204_NO_CONTENT)
