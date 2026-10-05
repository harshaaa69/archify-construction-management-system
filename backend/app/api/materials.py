from uuid import UUID

from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user, get_db
from app.models.user import User
from app.schemas.material import (
    MaterialCreate,
    MaterialResponse,
    MaterialUpdate,
)
from app.services.material_service import (
    create_project_material,
    get_project_material,
    list_project_materials,
    remove_project_material,
    update_project_material,
)


router = APIRouter(
    prefix="/projects/{project_id}/materials",
    tags=["Materials"],
)


@router.post(
    "",
    response_model=MaterialResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_material(
    project_id: UUID,
    data: MaterialCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return create_project_material(
        db,
        project_id,
        data,
        current_user,
    )


@router.get(
    "",
    response_model=list[MaterialResponse],
)
def get_materials(
    project_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return list_project_materials(
        db,
        project_id,
        current_user,
    )


@router.get(
    "/{material_id}",
    response_model=MaterialResponse,
)
def get_material(
    project_id: UUID,
    material_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return get_project_material(
        db,
        project_id,
        material_id,
        current_user,
    )


@router.patch(
    "/{material_id}",
    response_model=MaterialResponse,
)
def update_material(
    project_id: UUID,
    material_id: UUID,
    data: MaterialUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return update_project_material(
        db,
        project_id,
        material_id,
        data,
        current_user,
    )


@router.delete(
    "/{material_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_material(
    project_id: UUID,
    material_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    remove_project_material(
        db,
        project_id,
        material_id,
        current_user,
    )

    return Response(
        status_code=status.HTTP_204_NO_CONTENT,
    )