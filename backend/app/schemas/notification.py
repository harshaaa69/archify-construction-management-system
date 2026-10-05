from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field, model_validator

from app.models.notification import NotificationType


class NotificationCreate(BaseModel):
    user_id: UUID
    project_id: UUID | None = None
    type: NotificationType = NotificationType.GENERAL
    title: str = Field(min_length=2, max_length=200)
    message: str = Field(min_length=2)
    related_entity_id: UUID | None = None

    @model_validator(mode="after")
    def normalize_values(self):
        self.title = self.title.strip()
        self.message = self.message.strip()

        return self


class NotificationResponse(BaseModel):
    id: UUID
    user_id: UUID
    project_id: UUID | None
    type: NotificationType
    title: str
    message: str
    related_entity_id: UUID | None
    is_read: bool
    read_at: datetime | None
    created_at: datetime

    model_config = {
        "from_attributes": True,
    }


class NotificationUnreadCountResponse(BaseModel):
    unread_count: int