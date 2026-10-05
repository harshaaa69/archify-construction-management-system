from datetime import date, datetime
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, Field, model_validator

from app.models.wage import WageStatus


class WageCreate(BaseModel):
    worker_id: UUID
    period_start: date
    period_end: date
    amount_paid: Decimal = Field(default=Decimal("0"), ge=0)
    payment_date: date | None = None
    remarks: str | None = None

    @model_validator(mode="after")
    def validate_values(self):
        if self.period_end < self.period_start:
            raise ValueError(
                "Period end cannot be earlier than period start"
            )

        if self.remarks is not None:
            self.remarks = self.remarks.strip() or None

        return self


class WageUpdate(BaseModel):
    amount_paid: Decimal | None = Field(default=None, ge=0)
    payment_date: date | None = None
    remarks: str | None = None

    @model_validator(mode="after")
    def normalize_values(self):
        if self.remarks is not None:
            self.remarks = self.remarks.strip() or None

        return self


class WageResponse(BaseModel):
    id: UUID
    project_id: UUID
    worker_id: UUID
    period_start: date
    period_end: date
    total_work_units: Decimal
    daily_wage: Decimal
    gross_wage: Decimal
    amount_paid: Decimal
    balance_amount: Decimal
    status: WageStatus
    payment_date: date | None
    remarks: str | None
    created_by: UUID
    created_at: datetime
    updated_at: datetime

    model_config = {
        "from_attributes": True,
    }