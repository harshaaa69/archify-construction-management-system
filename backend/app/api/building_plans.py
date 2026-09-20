from uuid import UUID

from fastapi import APIRouter, Depends, File, Form, UploadFile
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user, get_db
from app.models.user import User
from app.schemas.building_plan import (
    PlanResponse,
    PlanStatusUpdate,
)
from app.schemas.building_plan_review import PlanReviewResponse
from app.services.building_plan_service import (
    change_plan_status,
    get_plan_file_path,
    list_building_plans,
    list_plan_reviews,
    upload_building_plan,
)


router = APIRouter(
    prefix="/projects/{project_id}/plans",
    tags=["Building Plans"],
)


@router.post(
    "",
    response_model=PlanResponse,
)
async def upload_plan(
    project_id: UUID,
    title: str = Form(...),
    description: str | None = Form(default=None),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return await upload_building_plan(
        db,
        project_id,
        title,
        description,
        file,
        current_user,
    )


@router.get(
    "",
    response_model=list[PlanResponse],
)
def get_plans(
    project_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return list_building_plans(
        db,
        project_id,
        current_user,
    )


@router.get(
    "/{plan_id}/reviews",
    response_model=list[PlanReviewResponse],
)
def get_plan_reviews(
    project_id: UUID,
    plan_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return list_plan_reviews(
        db,
        project_id,
        plan_id,
        current_user,
    )


@router.get(
    "/{plan_id}/file",
)
def download_plan(
    project_id: UUID,
    plan_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    plan, file_path = get_plan_file_path(
        db,
        project_id,
        plan_id,
        current_user,
    )

    return FileResponse(
        path=file_path,
        filename=plan.original_file_name,
    )


@router.patch(
    "/{plan_id}/status",
    response_model=PlanResponse,
)
def update_status(
    project_id: UUID,
    plan_id: UUID,
    data: PlanStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return change_plan_status(
        db,
        project_id,
        plan_id,
        data,
        current_user,
    )