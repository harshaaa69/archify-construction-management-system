from datetime import date, datetime
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from app.models.project import ProjectStatus


class ProjectCreate(BaseModel):
    name: str = Field(min_length=2, max_length=150)
    description: str | None = None
    location: str = Field(min_length=2, max_length=255)
    project_type: str = Field(min_length=2, max_length=100)
    budget: Decimal = Field(gt=0)
    start_date: date | None = None
    expected_end_date: date | None = None


class ProjectUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=150)
    description: str | None = None
    location: str | None = Field(default=None, min_length=2, max_length=255)
    project_type: str | None = Field(default=None, min_length=2, max_length=100)
    status: ProjectStatus | None = None
    budget: Decimal | None = Field(default=None, gt=0)
    actual_cost: Decimal | None = Field(default=None, ge=0)
    progress_percentage: int | None = Field(default=None, ge=0, le=100)
    start_date: date | None = None
    expected_end_date: date | None = None
    actual_end_date: date | None = None
    architect_id: UUID | None = None
    civil_engineer_id: UUID | None = None
    contractor_id: UUID | None = None


class ProjectResponse(BaseModel):
    id: UUID
    name: str
    description: str | None
    location: str
    project_type: str
    status: ProjectStatus
    budget: Decimal
    actual_cost: Decimal
    progress_percentage: int
    start_date: date | None
    expected_end_date: date | None
    actual_end_date: date | None
    client_id: UUID
    architect_id: UUID | None
    civil_engineer_id: UUID | None
    contractor_id: UUID | None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)