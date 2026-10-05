from datetime import date
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.wage import Wage


def create_wage(
    db: Session,
    wage: Wage,
) -> Wage:
    db.add(wage)
    db.commit()
    db.refresh(wage)

    return wage


def get_wage_by_id(
    db: Session,
    wage_id: UUID,
) -> Wage | None:
    return db.get(Wage, wage_id)


def get_existing_wage_for_period(
    db: Session,
    worker_id: UUID,
    period_start: date,
    period_end: date,
) -> Wage | None:
    statement = select(Wage).where(
        Wage.worker_id == worker_id,
        Wage.period_start == period_start,
        Wage.period_end == period_end,
    )

    return db.scalar(statement)


def get_project_wages(
    db: Session,
    project_id: UUID,
) -> list[Wage]:
    statement = (
        select(Wage)
        .where(Wage.project_id == project_id)
        .order_by(
            Wage.period_end.desc(),
            Wage.created_at.desc(),
        )
    )

    return list(db.scalars(statement).all())


def get_worker_wages(
    db: Session,
    project_id: UUID,
    worker_id: UUID,
) -> list[Wage]:
    statement = (
        select(Wage)
        .where(
            Wage.project_id == project_id,
            Wage.worker_id == worker_id,
        )
        .order_by(
            Wage.period_end.desc(),
        )
    )

    return list(db.scalars(statement).all())


def update_wage(
    db: Session,
    wage: Wage,
) -> Wage:
    db.add(wage)
    db.commit()
    db.refresh(wage)

    return wage