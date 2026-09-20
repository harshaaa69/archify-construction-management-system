from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from app.models.building_plan import PlanStatus


class PlanResponse(BaseModel):
    id: UUID
    project_id: UUID
    uploaded_by: UUID
    title: str
    description: str | None
    version: int
    original_file_name: str
    file_type: str
    status: PlanStatus
    review_note: str | None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class PlanStatusUpdate(BaseModel):
    status: PlanStatus
    review_note: str | None = Field(
        default=None,
        max_length=1000,
    )