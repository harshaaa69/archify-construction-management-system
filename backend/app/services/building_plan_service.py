import uuid
from pathlib import Path
from uuid import UUID

from fastapi import HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.models.building_plan import BuildingPlan, PlanStatus
from app.models.building_plan_review import BuildingPlanReview
from app.models.notification import NotificationType
from app.models.user import User, UserRole
from app.repositories.building_plan_repository import (
    create_plan,
    get_next_version,
    get_plan_by_id,
    get_project_plans,
)
from app.repositories.building_plan_review_repository import (
    create_plan_review,
    get_reviews_for_plan,
)
from app.schemas.building_plan import PlanStatusUpdate
from app.schemas.building_plan_review import PlanReviewResponse
from app.schemas.notification import NotificationCreate
from app.services.notification_service import create_user_notification
from app.services.project_service import get_project


BACKEND_ROOT = Path(__file__).resolve().parents[2]
PLAN_STORAGE = BACKEND_ROOT / "storage" / "plans"

ALLOWED_FILE_TYPES = {
    ".pdf",
    ".png",
    ".jpg",
    ".jpeg",
}

MAX_FILE_SIZE = 15 * 1024 * 1024


async def upload_building_plan(
    db: Session,
    project_id: UUID,
    title: str,
    description: str | None,
    file: UploadFile,
    current_user: User,
) -> BuildingPlan:
    project = get_project(
        db,
        project_id,
        current_user,
    )

    if current_user.role not in [
        UserRole.ARCHITECT,
        UserRole.CLIENT,
        UserRole.ADMIN,
    ]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to upload building plans",
        )

    clean_title = title.strip()

    if len(clean_title) < 2:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Plan title is required",
        )

    if not file.filename:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A plan file is required",
        )

    extension = Path(file.filename).suffix.lower()

    if extension not in ALLOWED_FILE_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only PDF, PNG, JPG and JPEG files are allowed",
        )

    content = await file.read()

    if len(content) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Plan file must not exceed 15 MB",
        )

    version = get_next_version(
        db,
        project.id,
        clean_title,
    )

    project_directory = PLAN_STORAGE / str(project.id)

    project_directory.mkdir(
        parents=True,
        exist_ok=True,
    )

    stored_file_name = f"{uuid.uuid4()}{extension}"
    storage_path = project_directory / stored_file_name

    storage_path.write_bytes(content)

    plan = BuildingPlan(
        project_id=project.id,
        uploaded_by=current_user.id,
        title=clean_title,
        description=description,
        version=version,
        original_file_name=file.filename,
        stored_file_name=stored_file_name,
        file_type=extension.removeprefix("."),
    )

    try:
        return create_plan(
            db,
            plan,
        )
    except Exception:
        if storage_path.exists():
            storage_path.unlink()

        raise


def list_building_plans(
    db: Session,
    project_id: UUID,
    current_user: User,
) -> list[BuildingPlan]:
    project = get_project(
        db,
        project_id,
        current_user,
    )

    return get_project_plans(
        db,
        project.id,
    )


def get_building_plan(
    db: Session,
    project_id: UUID,
    plan_id: UUID,
    current_user: User,
) -> BuildingPlan:
    project = get_project(
        db,
        project_id,
        current_user,
    )

    plan = get_plan_by_id(
        db,
        plan_id,
    )

    if (
        plan is None
        or plan.project_id != project.id
    ):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Building plan not found",
        )

    return plan


def get_plan_file_path(
    db: Session,
    project_id: UUID,
    plan_id: UUID,
    current_user: User,
) -> tuple[BuildingPlan, Path]:
    plan = get_building_plan(
        db,
        project_id,
        plan_id,
        current_user,
    )

    file_path = (
        PLAN_STORAGE
        / str(plan.project_id)
        / plan.stored_file_name
    )

    if not file_path.exists():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Building plan file not found",
        )

    return plan, file_path


def change_plan_status(
    db: Session,
    project_id: UUID,
    plan_id: UUID,
    data: PlanStatusUpdate,
    current_user: User,
) -> BuildingPlan:
    project = get_project(
        db,
        project_id,
        current_user,
    )

    plan = get_building_plan(
        db,
        project_id,
        plan_id,
        current_user,
    )

    validate_status_change(
        plan,
        data.status,
        current_user,
    )

    previous_status = plan.status

    plan.status = data.status
    plan.review_note = data.review_note

    review = BuildingPlanReview(
        plan_id=plan.id,
        reviewed_by=current_user.id,
        reviewer_role=current_user.role,
        previous_status=previous_status,
        new_status=data.status,
        review_note=data.review_note,
    )

    create_plan_review(
        db,
        review,
    )

    db.add(plan)
    db.commit()
    db.refresh(plan)

    if data.status == PlanStatus.SUBMITTED:
        if (
            project.civil_engineer_id is not None
            and project.civil_engineer_id != current_user.id
        ):
            create_user_notification(
                db,
                NotificationCreate(
                    user_id=project.civil_engineer_id,
                    project_id=project.id,
                    type=NotificationType.BUILDING_PLAN,
                    title="Building plan submitted",
                    message=f'"{plan.title}" has been submitted for engineering review.',
                    related_entity_id=plan.id,
                ),
            )

    elif data.status == PlanStatus.ENGINEER_APPROVED:
        if (
            project.client_id is not None
            and project.client_id != current_user.id
        ):
            create_user_notification(
                db,
                NotificationCreate(
                    user_id=project.client_id,
                    project_id=project.id,
                    type=NotificationType.BUILDING_PLAN,
                    title="Building plan approved by engineer",
                    message=f'"{plan.title}" has passed engineering review and is ready for your final approval.',
                    related_entity_id=plan.id,
                ),
            )

    elif data.status == PlanStatus.REVISION_REQUESTED:
        if (
            project.architect_id is not None
            and project.architect_id != current_user.id
        ):
            create_user_notification(
                db,
                NotificationCreate(
                    user_id=project.architect_id,
                    project_id=project.id,
                    type=NotificationType.BUILDING_PLAN,
                    title="Building plan revision requested",
                    message=f'Revisions have been requested for "{plan.title}".',
                    related_entity_id=plan.id,
                ),
            )

    elif data.status == PlanStatus.CLIENT_APPROVED:
        possible_recipient_ids = [
            project.architect_id,
            project.civil_engineer_id,
            project.contractor_id,
        ]

        recipient_ids = {
            recipient_id
            for recipient_id in possible_recipient_ids
            if (
                recipient_id is not None
                and recipient_id != current_user.id
            )
        }

        for recipient_id in recipient_ids:
            create_user_notification(
                db,
                NotificationCreate(
                    user_id=recipient_id,
                    project_id=project.id,
                    type=NotificationType.BUILDING_PLAN,
                    title="Building plan fully approved",
                    message=f'"{plan.title}" has received final client approval.',
                    related_entity_id=plan.id,
                ),
            )

    return plan


def list_plan_reviews(
    db: Session,
    project_id: UUID,
    plan_id: UUID,
    current_user: User,
) -> list[PlanReviewResponse]:
    plan = get_building_plan(
        db,
        project_id,
        plan_id,
        current_user,
    )

    review_rows = get_reviews_for_plan(
        db,
        plan.id,
    )

    return [
        PlanReviewResponse(
            id=review.id,
            plan_id=review.plan_id,
            reviewed_by=review.reviewed_by,
            reviewer_name=reviewer_name,
            reviewer_role=review.reviewer_role,
            previous_status=review.previous_status,
            new_status=review.new_status,
            review_note=review.review_note,
            created_at=review.created_at,
        )
        for review, reviewer_name in review_rows
    ]


def validate_status_change(
    plan: BuildingPlan,
    new_status: PlanStatus,
    current_user: User,
) -> None:
    if current_user.role == UserRole.ADMIN:
        return

    if new_status == PlanStatus.SUBMITTED:
        if current_user.role != UserRole.ARCHITECT:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Only the architect can submit a building plan",
            )

        if plan.status not in [
            PlanStatus.DRAFT,
            PlanStatus.REVISION_REQUESTED,
        ]:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="This plan cannot be submitted in its current status",
            )

        return

    if new_status in [
        PlanStatus.ENGINEER_APPROVED,
        PlanStatus.REVISION_REQUESTED,
    ]:
        if current_user.role != UserRole.CIVIL_ENGINEER:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Only the civil engineer can review this building plan",
            )

        if plan.status != PlanStatus.SUBMITTED:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Only submitted plans can be reviewed",
            )

        return

    if new_status == PlanStatus.CLIENT_APPROVED:
        if current_user.role != UserRole.CLIENT:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Only the client can provide final approval",
            )

        if plan.status != PlanStatus.ENGINEER_APPROVED:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Engineer approval is required before client approval",
            )

        return

    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="This plan status cannot be changed manually",
    )