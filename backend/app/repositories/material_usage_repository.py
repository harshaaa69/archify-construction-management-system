
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.material import Material
from app.models.material_usage import MaterialUsage


def create_material_usage(
    db: Session,
    material_usage: MaterialUsage,
) -> MaterialUsage:
    db.add(material_usage)
    db.flush()
    return material_usage


def get_material_usage_by_id(
    db: Session,
    material_usage_id: UUID,
) -> MaterialUsage | None:
    return db.get(MaterialUsage, material_usage_id)


def get_project_material_usage(
    db: Session,
    project_id: UUID,
) -> list[MaterialUsage]:
    statement = (
        select(MaterialUsage)
        .where(MaterialUsage.project_id == project_id)
        .order_by(
            MaterialUsage.usage_date.desc(),
            MaterialUsage.created_at.desc(),
        )
    )

    return list(db.scalars(statement).all())


def get_material_usage_history(
    db: Session,
    project_id: UUID,
    material_id: UUID,
) -> list[MaterialUsage]:
    statement = (
        select(MaterialUsage)
        .where(
            MaterialUsage.project_id == project_id,
            MaterialUsage.material_id == material_id,
        )
        .order_by(
            MaterialUsage.usage_date.desc(),
            MaterialUsage.created_at.desc(),
        )
    )

    return list(db.scalars(statement).all())


def get_milestone_material_usage(
    db: Session,
    project_id: UUID,
    milestone_id: UUID,
) -> list[MaterialUsage]:
    statement = (
        select(MaterialUsage)
        .where(
            MaterialUsage.project_id == project_id,
            MaterialUsage.milestone_id == milestone_id,
        )
        .order_by(
            MaterialUsage.usage_date.desc(),
            MaterialUsage.created_at.desc(),
        )
    )

    return list(db.scalars(statement).all())


def get_material_for_update(
    db: Session,
    project_id: UUID,
    material_id: UUID,
) -> Material | None:
    statement = (
        select(Material)
        .where(
            Material.id == material_id,
            Material.project_id == project_id,
        )
        .with_for_update()
    )

    return db.scalar(statement)


def update_material_usage(
    db: Session,
    material_usage: MaterialUsage,
) -> MaterialUsage:
    db.add(material_usage)
    db.flush()
    return material_usage


def delete_material_usage(
    db: Session,
    material_usage: MaterialUsage,
) -> None:
    db.delete(material_usage)
    db.flush()
