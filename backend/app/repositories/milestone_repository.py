from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.milestone import Milestone


def create_milestone(
    db: Session,
    milestone: Milestone,
) -> Milestone:
    db.add(milestone)
    db.commit()
    db.refresh(milestone)

    return milestone


def get_milestone_by_id(
    db: Session,
    milestone_id: UUID,
) -> Milestone | None:
    return db.get(Milestone, milestone_id)


def get_project_milestones(
    db: Session,
    project_id: UUID,
) -> list[Milestone]:
    statement = (
        select(Milestone)
        .where(Milestone.project_id == project_id)
        .order_by(
            Milestone.due_date.asc().nulls_last(),
            Milestone.created_at.asc(),
        )
    )

    return list(db.scalars(statement).all())


def update_milestone(
    db: Session,
    milestone: Milestone,
) -> Milestone:
    db.add(milestone)
    db.commit()
    db.refresh(milestone)

    return milestone


def delete_milestone(
    db: Session,
    milestone: Milestone,
) -> None:
    db.delete(milestone)
    db.commit()