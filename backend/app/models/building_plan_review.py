import uuid
from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, Text, func
from sqlalchemy.dialects.postgresql import ENUM, UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base
from app.models.building_plan import PlanStatus
from app.models.user import UserRole


class BuildingPlanReview(Base):
    __tablename__ = "building_plan_reviews"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    plan_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("building_plans.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    reviewed_by: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    reviewer_role: Mapped[UserRole] = mapped_column(
        ENUM(
            UserRole,
            name="user_role",
            create_type=False,
            values_callable=lambda roles: [role.value for role in roles],
        ),
        nullable=False,
    )
    previous_status: Mapped[PlanStatus] = mapped_column(
        ENUM(
            PlanStatus,
            name="plan_status",
            create_type=False,
            values_callable=lambda statuses: [
                status.value for status in statuses
            ],
        ),
        nullable=False,
    )
    new_status: Mapped[PlanStatus] = mapped_column(
        ENUM(
            PlanStatus,
            name="plan_status",
            create_type=False,
            values_callable=lambda statuses: [
                status.value for status in statuses
            ],
        ),
        nullable=False,
    )
    review_note: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )