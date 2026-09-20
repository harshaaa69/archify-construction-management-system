from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.building_plan import BuildingPlan


def create_plan(
    db: Session,
    plan: BuildingPlan,
) -> BuildingPlan:
    db.add(plan)
    db.commit()
    db.refresh(plan)

    return plan


def get_plan_by_id(
    db: Session,
    plan_id: UUID,
) -> BuildingPlan | None:
    return db.get(BuildingPlan, plan_id)


def get_project_plans(
    db: Session,
    project_id: UUID,
) -> list[BuildingPlan]:
    statement = (
        select(BuildingPlan)
        .where(BuildingPlan.project_id == project_id)
        .order_by(
            BuildingPlan.title.asc(),
            BuildingPlan.version.desc(),
        )
    )

    return list(db.scalars(statement).all())


def get_next_version(
    db: Session,
    project_id: UUID,
    title: str,
) -> int:
    statement = select(
        func.max(BuildingPlan.version)
    ).where(
        BuildingPlan.project_id == project_id,
        func.lower(BuildingPlan.title) == title.lower(),
    )

    latest_version = db.scalar(statement)

    return (latest_version or 0) + 1


def update_plan(
    db: Session,
    plan: BuildingPlan,
) -> BuildingPlan:
    db.add(plan)
    db.commit()
    db.refresh(plan)

    return plan