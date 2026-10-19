
from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class AdminDashboardResponse(BaseModel):
    total_users: int
    active_users: int
    inactive_users: int
    users_by_role: dict[str, int]
    total_projects: int
    projects_by_status: dict[str, int]
    total_activity_logs: int


class AdminUserResponse(BaseModel):
    id: UUID
    full_name: str
    email: str
    phone: str | None
    role: str
    is_active: bool
    is_verified: bool
    created_at: datetime


class AdminUserListResponse(BaseModel):
    total: int
    items: list[AdminUserResponse]


class AdminUserStatusRequest(BaseModel):
    is_active: bool

    model_config = ConfigDict(extra="forbid")


class AdminProjectResponse(BaseModel):
    id: UUID
    name: str
    location: str | None
    project_type: str | None
    status: str
    progress_percentage: float
    budget: float
    actual_cost: float
    client_id: UUID
    created_at: datetime


class AdminProjectListResponse(BaseModel):
    total: int
    items: list[AdminProjectResponse]


class AdminActivityLogResponse(BaseModel):
    id: UUID
    admin_id: UUID
    action: str
    entity_type: str
    entity_id: UUID | None
    details: str | None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class AdminActivityLogListResponse(BaseModel):
    total: int
    items: list[AdminActivityLogResponse]
