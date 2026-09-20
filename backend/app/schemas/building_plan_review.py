from datetime import datetime
from uuid import UUID

from pydantic import BaseModel

from app.models.building_plan import PlanStatus
from app.models.user import UserRole


class PlanReviewResponse(BaseModel):
    id: UUID
    plan_id: UUID
    reviewed_by: UUID
    reviewer_name: str
    reviewer_role: UserRole
    previous_status: PlanStatus
    new_status: PlanStatus
    review_note: str | None
    created_at: datetime