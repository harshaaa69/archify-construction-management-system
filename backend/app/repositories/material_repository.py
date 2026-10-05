from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.material import Material


def create_material(
    db: Session,
    material: Material,
) -> Material:
    db.add(material)
    db.commit()
    db.refresh(material)

    return material


def get_material_by_id(
    db: Session,
    material_id: UUID,
) -> Material | None:
    return db.get(Material, material_id)


def get_project_materials(
    db: Session,
    project_id: UUID,
) -> list[Material]:
    statement = (
        select(Material)
        .where(Material.project_id == project_id)
        .order_by(
            Material.name.asc(),
            Material.created_at.asc(),
        )
    )

    return list(db.scalars(statement).all())


def update_material(
    db: Session,
    material: Material,
) -> Material:
    db.add(material)
    db.commit()
    db.refresh(material)

    return material


def delete_material(
    db: Session,
    material: Material,
) -> None:
    db.delete(material)
    db.commit()