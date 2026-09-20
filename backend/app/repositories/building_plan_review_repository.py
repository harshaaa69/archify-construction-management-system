from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.building_plan_review import BuildingPlanReview
from app.models.user import User


def create_plan_review(
    db: Session,
    review: BuildingPlanReview,
) -> BuildingPlanReview:
    db.add(review)
    db.flush()

    return review


def get_reviews_for_plan(
    db: Session,
    plan_id: UUID,
) -> list[tuple[BuildingPlanReview, str]]:
    statement = (
        select(
            BuildingPlanReview,
            User.full_name,
        )
        .join(
            User,
            User.id == BuildingPlanReview.reviewed_by,
        )
        .where(
            BuildingPlanReview.plan_id == plan_id,
        )
        .order_by(
            BuildingPlanReview.created_at.asc(),
        )
    )

    result = db.execute(statement)

    return list(result.tuples().all())