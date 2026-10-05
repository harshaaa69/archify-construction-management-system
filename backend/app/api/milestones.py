from uuid import UUID

from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user, get_db
from app.models.user import User
from app.schemas.milestone import (
    MilestoneCreate,
    MilestoneResponse,
    MilestoneUpdate,
)
from app.services.milestone_service import (
    create_project_milestone,
    get_project_milestone,
    list_project_milestones,
    remove_project_milestone,
    update_project_milestone,
)


router = APIRouter(
    prefix="/projects/{project_id}/milestones",
    tags=["Milestones"],
)


@router.post(
    "",
    response_model=MilestoneResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_milestone(
    project_id: UUID,
    data: MilestoneCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return create_project_milestone(
        db,
        project_id,
        data,
        current_user,
    )


@router.get(
    "",
    response_model=list[MilestoneResponse],
)
def get_milestones(
    project_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return list_project_milestones(
        db,
        project_id,
        current_user,
    )


@router.get(
    "/{milestone_id}",
    response_model=MilestoneResponse,
)
def get_milestone(
    project_id: UUID,
    milestone_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return get_project_milestone(
        db,
        project_id,
        milestone_id,
        current_user,
    )


@router.patch(
    "/{milestone_id}",
    response_model=MilestoneResponse,
)
def update_milestone(
    project_id: UUID,
    milestone_id: UUID,
    data: MilestoneUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return update_project_milestone(
        db,
        project_id,
        milestone_id,
        data,
        current_user,
    )


@router.delete(
    "/{milestone_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_milestone(
    project_id: UUID,
    milestone_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    remove_project_milestone(
        db,
        project_id,
        milestone_id,
        current_user,
    )

    return Response(
        status_code=status.HTTP_204_NO_CONTENT,
    )