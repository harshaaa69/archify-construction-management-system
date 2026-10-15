
from datetime import date, datetime
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


class MaterialUsageCreate(BaseModel):
    material_id: UUID
    milestone_id: UUID | None = None
    quantity_used: Decimal = Field(gt=0, max_digits=12, decimal_places=2)
    usage_date: date
    work_description: str = Field(min_length=2, max_length=200)
    remarks: str | None = None

    @field_validator("work_description")
    @classmethod
    def validate_work_description(cls, value: str) -> str:
        value = value.strip()

        if len(value) < 2:
            raise ValueError("Work description must contain at least 2 characters")

        return value

    @field_validator("remarks")
    @classmethod
    def clean_remarks(cls, value: str | None) -> str | None:
        if value is None:
            return None

        return value.strip() or None

    @field_validator("usage_date")
    @classmethod
    def validate_usage_date(cls, value: date) -> date:
        if value > date.today():
            raise ValueError("Usage date cannot be in the future")

        return value


class MaterialUsageUpdate(BaseModel):
    milestone_id: UUID | None = None
    quantity_used: Decimal | None = Field(
        default=None,
        gt=0,
        max_digits=12,
        decimal_places=2,
    )
    usage_date: date | None = None
    work_description: str | None = Field(
        default=None,
        min_length=2,
        max_length=200,
    )
    remarks: str | None = None

    @field_validator("work_description")
    @classmethod
    def validate_work_description(cls, value: str | None) -> str | None:
        if value is None:
            return None

        value = value.strip()

        if len(value) < 2:
            raise ValueError("Work description must contain at least 2 characters")

        return value

    @field_validator("remarks")
    @classmethod
    def clean_remarks(cls, value: str | None) -> str | None:
        if value is None:
            return None

        return value.strip() or None

    @field_validator("usage_date")
    @classmethod
    def validate_usage_date(cls, value: date | None) -> date | None:
        if value is not None and value > date.today():
            raise ValueError("Usage date cannot be in the future")

        return value

    @model_validator(mode="after")
    def validate_required_fields(self):
        for field_name in (
            "quantity_used",
            "usage_date",
            "work_description",
        ):
            if (
                field_name in self.model_fields_set
                and getattr(self, field_name) is None
            ):
                raise ValueError(f"{field_name} cannot be null")

        return self


class MaterialUsageResponse(BaseModel):
    id: UUID
    project_id: UUID
    material_id: UUID
    milestone_id: UUID | None
    quantity_used: Decimal
    unit_cost: Decimal
    total_cost: Decimal
    usage_date: date
    work_description: str
    remarks: str | None
    recorded_by: UUID
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
