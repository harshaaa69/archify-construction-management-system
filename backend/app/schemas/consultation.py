from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field, model_validator

from app.models.consultation import (
    ConsultationPriority,
    ConsultationStatus,
)


class ConsultationCreate(BaseModel):
    subject: str = Field(min_length=2, max_length=200)
    description: str = Field(min_length=2)
    priority: ConsultationPriority = ConsultationPriority.MEDIUM
    assigned_to: UUID | None = None

    @model_validator(mode="after")
    def normalize_values(self):
        self.subject = self.subject.strip()
        self.description = self.description.strip()

        return self


class ConsultationUpdate(BaseModel):
    subject: str | None = Field(
        default=None,
        min_length=2,
        max_length=200,
    )
    description: str | None = Field(
        default=None,
        min_length=2,
    )
    priority: ConsultationPriority | None = None
    assigned_to: UUID | None = None
    status: ConsultationStatus | None = None

    @model_validator(mode="after")
    def normalize_values(self):
        if self.subject is not None:
            self.subject = self.subject.strip()

        if self.description is not None:
            self.description = self.description.strip()

        return self


class ConsultationResponseCreate(BaseModel):
    response: str = Field(min_length=2)

    @model_validator(mode="after")
    def normalize_values(self):
        self.response = self.response.strip()

        return self


class ConsultationResponse(BaseModel):
    id: UUID
    project_id: UUID
    created_by: UUID
    assigned_to: UUID | None
    subject: str
    description: str
    priority: ConsultationPriority
    status: ConsultationStatus
    response: str | None
    responded_by: UUID | None
    responded_at: datetime | None
    created_at: datetime
    updated_at: datetime

    model_config = {
        "from_attributes": True,
    }