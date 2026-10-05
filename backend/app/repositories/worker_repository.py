from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.worker import Worker


def create_worker(
    db: Session,
    worker: Worker,
) -> Worker:
    db.add(worker)
    db.commit()
    db.refresh(worker)

    return worker


def get_worker_by_id(
    db: Session,
    worker_id: UUID,
) -> Worker | None:
    return db.get(Worker, worker_id)


def get_project_workers(
    db: Session,
    project_id: UUID,
) -> list[Worker]:
    statement = (
        select(Worker)
        .where(Worker.project_id == project_id)
        .order_by(
            Worker.status.asc(),
            Worker.full_name.asc(),
        )
    )

    return list(db.scalars(statement).all())


def update_worker(
    db: Session,
    worker: Worker,
) -> Worker:
    db.add(worker)
    db.commit()
    db.refresh(worker)

    return worker