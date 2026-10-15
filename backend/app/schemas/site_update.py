
from datetime import date, datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


class SiteUpdateCreate(BaseModel):
    milestone_id: UUID | None = None
    title: str = Field(min_length=2, max_length=200)
    description: str = Field(min_length=2)
    progress_percentage: int = Field(default=0, ge=0, le=100)
    image_url: str | None = Field(default=None, max_length=500)
    update_date: date

    @field_validator("title", "description")
    @classmethod
    def clean_required_text(cls, value: str) -> str:
        value = value.strip()

        if len(value) < 2:
            raise ValueError("Must contain at least 2 characters")

        return value

    @field_validator("image_url")
    @classmethod
    def clean_image_url(cls, value: str | None) -> str | None:
        if value is None:
            return None

        return value.strip() or None


class SiteUpdateUpdate(BaseModel):
    milestone_id: UUID | None = None
    title: str | None = Field(default=None, min_length=2, max_length=200)
    description: str | None = Field(default=None, min_length=2)
    progress_percentage: int | None = Field(default=None, ge=0, le=100)
    image_url: str | None = Field(default=None, max_length=500)
    update_date: date | None = None

    @field_validator("title", "description")
    @classmethod
    def clean_required_text(cls, value: str | None) -> str | None:
        if value is None:
            return None

        value = value.strip()

        if len(value) < 2:
            raise ValueError("Must contain at least 2 characters")

        return value

    @field_validator("image_url")
    @classmethod
    def clean_image_url(cls, value: str | None) -> str | None:
        if value is None:
            return None

        return value.strip() or None

    @model_validator(mode="after")
    def validate_required_fields(self):
        for field_name in (
            "title",
            "description",
            "progress_percentage",
            "update_date",
        ):
            if (
                field_name in self.model_fields_set
                and getattr(self, field_name) is None
            ):
                raise ValueError(f"{field_name} cannot be null")

        return self


class SiteUpdateResponse(BaseModel):
    id: UUID
    project_id: UUID
    milestone_id: UUID | None
    title: str
    description: str
    progress_percentage: int
    image_url: str | None
    update_date: date
    created_by: UUID
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
