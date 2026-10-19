
from uuid import UUID

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user, get_db
from app.models.user import User
from app.schemas.reports import ProjectReportResponse
from app.services.report_service import (
    create_project_report,
    export_project_report_csv,
)


router = APIRouter(
    prefix="/reports",
    tags=["Reports & Analytics"],
)


@router.get(
    "/projects/{project_id}/summary",
    response_model=ProjectReportResponse,
)
def get_project_report(
    project_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return create_project_report(
        db=db,
        project_id=project_id,
        current_user=current_user,
    )


@router.get("/projects/{project_id}/csv")
def download_project_report(
    project_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return export_project_report_csv(
        db=db,
        project_id=project_id,
        current_user=current_user,
    )
