
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.site_update import SiteUpdate


def create_site_update(
    db: Session,
    site_update: SiteUpdate,
) -> SiteUpdate:
    db.add(site_update)
    db.commit()
    db.refresh(site_update)
    return site_update


def get_site_update_by_id(
    db: Session,
    site_update_id: UUID,
) -> SiteUpdate | None:
    return db.get(SiteUpdate, site_update_id)


def get_project_site_updates(
    db: Session,
    project_id: UUID,
) -> list[SiteUpdate]:
    statement = (
        select(SiteUpdate)
        .where(SiteUpdate.project_id == project_id)
        .order_by(
            SiteUpdate.update_date.desc(),
            SiteUpdate.created_at.desc(),
        )
    )

    return list(db.scalars(statement).all())


def get_milestone_site_updates(
    db: Session,
    project_id: UUID,
    milestone_id: UUID,
) -> list[SiteUpdate]:
    statement = (
        select(SiteUpdate)
        .where(
            SiteUpdate.project_id == project_id,
            SiteUpdate.milestone_id == milestone_id,
        )
        .order_by(
            SiteUpdate.update_date.desc(),
            SiteUpdate.created_at.desc(),
        )
    )

    return list(db.scalars(statement).all())


def update_site_update(
    db: Session,
    site_update: SiteUpdate,
) -> SiteUpdate:
    db.add(site_update)
    db.commit()
    db.refresh(site_update)
    return site_update


def delete_site_update(
    db: Session,
    site_update: SiteUpdate,
) -> None:
    db.delete(site_update)
    db.commit()
