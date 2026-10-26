from datetime import date, datetime
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, Field, model_validator

from app.models.worker import WorkerStatus


class WorkerCreate(BaseModel):
    full_name: str = Field(min_length=2, max_length=150)
    phone_number: str = Field(min_length=7, max_length=20)
    worker_type: str = Field(min_length=2, max_length=100)
    address: str | None = None
    daily_wage: Decimal = Field(default=Decimal("0"), ge=0)
    joining_date: date | None = None

    @model_validator(mode="after")
    def normalize_values(self):
        self.full_name = self.full_name.strip()
        self.phone_number = self.phone_number.strip()
        self.worker_type = self.worker_type.strip()

        if self.address is not None:
            self.address = self.address.strip() or None

        return self


class WorkerUpdate(BaseModel):
    full_name: str | None = Field(
        default=None,
        min_length=2,
        max_length=150,
    )
    phone_number: str | None = Field(
        default=None,
        min_length=7,
        max_length=20,
    )
    worker_type: str | None = Field(
        default=None,
        min_length=2,
        max_length=100,
    )
    address: str | None = None
    daily_wage: Decimal | None = Field(default=None, ge=0)
    joining_date: date | None = None
    status: WorkerStatus | None = None

    @model_validator(mode="after")
    def normalize_values(self):
        if self.full_name is not None:
            self.full_name = self.full_name.strip()

        if self.phone_number is not None:
            self.phone_number = self.phone_number.strip()

        if self.worker_type is not None:
            self.worker_type = self.worker_type.strip()

        if self.address is not None:
            self.address = self.address.strip() or None

        return self


class WorkerResponse(BaseModel):
    id: UUID
    project_id: UUID
    user_id: UUID | None
    full_name: str
    phone_number: str
    worker_type: str
    address: str | None
    daily_wage: Decimal
    joining_date: date
    status: WorkerStatus
    created_by: UUID
    created_at: datetime
    updated_at: datetime

    model_config = {
        "from_attributes": True,
    }


class WorkerAccountLink(BaseModel):
    user_id: UUID