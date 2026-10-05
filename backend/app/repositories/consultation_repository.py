from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.consultation import Consultation


def create_consultation(
    db: Session,
    consultation: Consultation,
) -> Consultation:
    db.add(consultation)
    db.commit()
    db.refresh(consultation)

    return consultation


def get_consultation_by_id(
    db: Session,
    consultation_id: UUID,
) -> Consultation | None:
    return db.get(
        Consultation,
        consultation_id,
    )


def get_project_consultations(
    db: Session,
    project_id: UUID,
) -> list[Consultation]:
    statement = (
        select(Consultation)
        .where(
            Consultation.project_id == project_id,
        )
        .order_by(
            Consultation.created_at.desc(),
        )
    )

    return list(
        db.scalars(statement).all()
    )


def update_consultation(
    db: Session,
    consultation: Consultation,
) -> Consultation:
    db.add(consultation)
    db.commit()
    db.refresh(consultation)

    return consultation