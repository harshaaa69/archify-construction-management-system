"""Add building plan review history

Revision ID: c91704547d05
Revises: 8cb16672f319
Create Date: 2026-09-20

"""

from collections.abc import Sequence

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = "c91704547d05"
down_revision: str | Sequence[str] | None = "8cb16672f319"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    user_role = postgresql.ENUM(
        "client",
        "architect",
        "civil_engineer",
        "contractor",
        "worker",
        "admin",
        name="user_role",
        create_type=False,
    )

    plan_status = postgresql.ENUM(
        "draft",
        "submitted",
        "revision_requested",
        "engineer_approved",
        "client_approved",
        name="plan_status",
        create_type=False,
    )

    op.create_table(
        "building_plan_reviews",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            nullable=False,
        ),
        sa.Column(
            "plan_id",
            postgresql.UUID(as_uuid=True),
            nullable=False,
        ),
        sa.Column(
            "reviewed_by",
            postgresql.UUID(as_uuid=True),
            nullable=False,
        ),
        sa.Column(
            "reviewer_role",
            user_role,
            nullable=False,
        ),
        sa.Column(
            "previous_status",
            plan_status,
            nullable=False,
        ),
        sa.Column(
            "new_status",
            plan_status,
            nullable=False,
        ),
        sa.Column(
            "review_note",
            sa.Text(),
            nullable=True,
        ),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(
            ["plan_id"],
            ["building_plans.id"],
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["reviewed_by"],
            ["users.id"],
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id"),
    )

    op.create_index(
        "ix_building_plan_reviews_plan_id",
        "building_plan_reviews",
        ["plan_id"],
        unique=False,
    )

    op.create_index(
        "ix_building_plan_reviews_reviewed_by",
        "building_plan_reviews",
        ["reviewed_by"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index(
        "ix_building_plan_reviews_reviewed_by",
        table_name="building_plan_reviews",
    )

    op.drop_index(
        "ix_building_plan_reviews_plan_id",
        table_name="building_plan_reviews",
    )

    op.drop_table("building_plan_reviews")