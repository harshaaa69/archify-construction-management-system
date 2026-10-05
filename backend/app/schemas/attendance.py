from datetime import date, datetime
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, Field, model_validator

from app.models.attendance import AttendanceStatus


class AttendanceCreate(BaseModel):
    worker_id: UUID
    attendance_date: date
    status: AttendanceStatus
    remarks: str | None = None

    @model_validator(mode="after")
    def normalize_values(self):
        if self.remarks is not None:
            self.remarks = self.remarks.strip() or None

        return self


class AttendanceUpdate(BaseModel):
    status: AttendanceStatus | None = None
    remarks: str | None = None

    @model_validator(mode="after")
    def normalize_values(self):
        if self.remarks is not None:
            self.remarks = self.remarks.strip() or None

        return self


class AttendanceResponse(BaseModel):
    id: UUID
    project_id: UUID
    worker_id: UUID
    attendance_date: date
    status: AttendanceStatus
    work_units: Decimal
    remarks: str | None
    marked_by: UUID
    created_at: datetime
    updated_at: datetime

    model_config = {
        "from_attributes": True,
    }