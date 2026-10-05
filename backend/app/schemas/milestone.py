from datetime import date, datetime
from uuid import UUID

from pydantic import BaseModel, Field, model_validator

from app.models.milestone import MilestonePriority, MilestoneStatus


class MilestoneCreate(BaseModel):
    title: str = Field(min_length=2, max_length=200)
    description: str | None = None
    priority: MilestonePriority = MilestonePriority.MEDIUM
    start_date: date | None = None
    due_date: date | None = None

    @model_validator(mode="after")
    def validate_dates(self):
        if (
            self.start_date is not None
            and self.due_date is not None
            and self.due_date < self.start_date
        ):
            raise ValueError(
                "Due date cannot be earlier than start date"
            )

        return self


class MilestoneUpdate(BaseModel):
    title: str | None = Field(
        default=None,
        min_length=2,
        max_length=200,
    )
    description: str | None = None
    priority: MilestonePriority | None = None
    status: MilestoneStatus | None = None
    progress_percentage: int | None = Field(
        default=None,
        ge=0,
        le=100,
    )
    start_date: date | None = None
    due_date: date | None = None

    @model_validator(mode="after")
    def validate_dates(self):
        if (
            self.start_date is not None
            and self.due_date is not None
            and self.due_date < self.start_date
        ):
            raise ValueError(
                "Due date cannot be earlier than start date"
            )

        return self


class MilestoneResponse(BaseModel):
    id: UUID
    project_id: UUID
    title: str
    description: str | None
    status: MilestoneStatus
    priority: MilestonePriority
    progress_percentage: int
    start_date: date | None
    due_date: date | None
    completed_at: datetime | None
    created_by: UUID
    created_at: datetime
    updated_at: datetime

    model_config = {
        "from_attributes": True,
    }