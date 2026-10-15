
from uuid import UUID

from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user, get_db
from app.models.user import User
from app.schemas.site_update import (
    SiteUpdateCreate,
    SiteUpdateResponse,
    SiteUpdateUpdate,
)
from app.services.site_update_service import (
    create_project_site_update,
    get_project_site_update,
    list_milestone_site_updates,
    list_project_site_updates,
    remove_project_site_update,
    update_project_site_update,
)


router = APIRouter(
    prefix="/projects/{project_id}/site-updates",
    tags=["Site Updates"],
)


@router.post(
    "",
    response_model=SiteUpdateResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_site_update(
    project_id: UUID,
    data: SiteUpdateCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return create_project_site_update(
        db,
        project_id,
        data,
        current_user,
    )


@router.get(
    "",
    response_model=list[SiteUpdateResponse],
)
def get_site_updates(
    project_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return list_project_site_updates(
        db,
        project_id,
        current_user,
    )


@router.get(
    "/milestone/{milestone_id}",
    response_model=list[SiteUpdateResponse],
)
def get_site_updates_by_milestone(
    project_id: UUID,
    milestone_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return list_milestone_site_updates(
        db,
        project_id,
        milestone_id,
        current_user,
    )


@router.get(
    "/{site_update_id}",
    response_model=SiteUpdateResponse,
)
def get_site_update(
    project_id: UUID,
    site_update_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return get_project_site_update(
        db,
        project_id,
        site_update_id,
        current_user,
    )


@router.patch(
    "/{site_update_id}",
    response_model=SiteUpdateResponse,
)
def update_site_update(
    project_id: UUID,
    site_update_id: UUID,
    data: SiteUpdateUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return update_project_site_update(
        db,
        project_id,
        site_update_id,
        data,
        current_user,
    )


@router.delete(
    "/{site_update_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_site_update(
    project_id: UUID,
    site_update_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    remove_project_site_update(
        db,
        project_id,
        site_update_id,
        current_user,
    )

    return Response(status_code=status.HTTP_204_NO_CONTENT)
