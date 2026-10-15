
from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator


class PortfolioCreate(BaseModel):
    project_id: UUID | None = None
    title: str = Field(min_length=2, max_length=200)
    description: str | None = None
    image_url: str | None = Field(default=None, max_length=500)
    project_url: str | None = Field(default=None, max_length=500)

    @field_validator("title")
    @classmethod
    def validate_title(cls, value: str) -> str:
        value = value.strip()

        if len(value) < 2:
            raise ValueError("Title must contain at least 2 characters")

        return value

    @field_validator("description", "image_url", "project_url")
    @classmethod
    def clean_optional_fields(cls, value: str | None) -> str | None:
        if value is None:
            return None

        value = value.strip()
        return value or None


class PortfolioUpdate(BaseModel):
    project_id: UUID | None = None
    title: str | None = Field(default=None, min_length=2, max_length=200)
    description: str | None = None
    image_url: str | None = Field(default=None, max_length=500)
    project_url: str | None = Field(default=None, max_length=500)

    @field_validator("title")
    @classmethod
    def validate_title(cls, value: str | None) -> str | None:
        if value is None:
            return None

        value = value.strip()

        if len(value) < 2:
            raise ValueError("Title must contain at least 2 characters")

        return value

    @field_validator("description", "image_url", "project_url")
    @classmethod
    def clean_optional_fields(cls, value: str | None) -> str | None:
        if value is None:
            return None

        value = value.strip()
        return value or None


class PortfolioResponse(BaseModel):
    id: UUID
    user_id: UUID
    project_id: UUID | None
    title: str
    description: str | None
    image_url: str | None
    project_url: str | None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
