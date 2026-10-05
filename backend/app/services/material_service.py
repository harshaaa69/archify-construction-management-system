from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.material import Material, MaterialStatus
from app.models.notification import NotificationType
from app.models.user import User, UserRole
from app.repositories.material_repository import (
    create_material,
    delete_material,
    get_material_by_id,
    get_project_materials,
    update_material,
)
from app.schemas.material import MaterialCreate, MaterialUpdate
from app.schemas.notification import NotificationCreate
from app.services.notification_service import create_user_notification
from app.services.project_service import get_project


CREATE_ROLES = {
    UserRole.CIVIL_ENGINEER,
    UserRole.CONTRACTOR,
    UserRole.ADMIN,
}

UPDATE_ROLES = {
    UserRole.CIVIL_ENGINEER,
    UserRole.CONTRACTOR,
    UserRole.ADMIN,
}

DELETE_ROLES = {
    UserRole.CIVIL_ENGINEER,
    UserRole.ADMIN,
}


def calculate_material_status(
    quantity,
    minimum_quantity,
) -> MaterialStatus:
    if quantity <= 0:
        return MaterialStatus.OUT_OF_STOCK

    if quantity <= minimum_quantity:
        return MaterialStatus.LOW_STOCK

    return MaterialStatus.AVAILABLE


def notify_material_stock_status(
    db: Session,
    project,
    material: Material,
    current_user: User,
) -> None:
    if material.status == MaterialStatus.AVAILABLE:
        return

    possible_recipient_ids = [
        project.civil_engineer_id,
        project.contractor_id,
    ]

    recipient_ids = {
        recipient_id
        for recipient_id in possible_recipient_ids
        if (
            recipient_id is not None
            and recipient_id != current_user.id
        )
    }

    if material.status == MaterialStatus.OUT_OF_STOCK:
        title = "Material out of stock"
        message = (
            f'"{material.name}" is out of stock '
            f"for this project."
        )
    else:
        title = "Material stock running low"
        message = (
            f'"{material.name}" has reached its '
            f"minimum stock level."
        )

    for recipient_id in recipient_ids:
        create_user_notification(
            db,
            NotificationCreate(
                user_id=recipient_id,
                project_id=project.id,
                type=NotificationType.MATERIAL,
                title=title,
                message=message,
                related_entity_id=material.id,
            ),
        )


def create_project_material(
    db: Session,
    project_id: UUID,
    data: MaterialCreate,
    current_user: User,
) -> Material:
    project = get_project(
        db,
        project_id,
        current_user,
    )

    if current_user.role not in CREATE_ROLES:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to create materials",
        )

    material_status = calculate_material_status(
        data.quantity,
        data.minimum_quantity,
    )

    material = Material(
        project_id=project.id,
        name=data.name,
        category=data.category,
        description=data.description,
        unit=data.unit,
        quantity=data.quantity,
        minimum_quantity=data.minimum_quantity,
        unit_cost=data.unit_cost,
        supplier_name=data.supplier_name,
        status=material_status,
        created_by=current_user.id,
    )

    material = create_material(
        db,
        material,
    )

    notify_material_stock_status(
        db,
        project,
        material,
        current_user,
    )

    return material


def list_project_materials(
    db: Session,
    project_id: UUID,
    current_user: User,
) -> list[Material]:
    project = get_project(
        db,
        project_id,
        current_user,
    )

    return get_project_materials(
        db,
        project.id,
    )


def get_project_material(
    db: Session,
    project_id: UUID,
    material_id: UUID,
    current_user: User,
) -> Material:
    project = get_project(
        db,
        project_id,
        current_user,
    )

    material = get_material_by_id(
        db,
        material_id,
    )

    if (
        material is None
        or material.project_id != project.id
    ):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Material not found",
        )

    return material


def update_project_material(
    db: Session,
    project_id: UUID,
    material_id: UUID,
    data: MaterialUpdate,
    current_user: User,
) -> Material:
    project = get_project(
        db,
        project_id,
        current_user,
    )

    material = get_project_material(
        db,
        project_id,
        material_id,
        current_user,
    )

    if current_user.role not in UPDATE_ROLES:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to update materials",
        )

    previous_status = material.status

    update_data = data.model_dump(
        exclude_unset=True,
    )

    if "name" in update_data:
        material.name = update_data["name"]

    if "category" in update_data:
        material.category = update_data["category"]

    if "description" in update_data:
        material.description = update_data["description"]

    if "unit" in update_data:
        material.unit = update_data["unit"]

    if "quantity" in update_data:
        material.quantity = update_data["quantity"]

    if "minimum_quantity" in update_data:
        material.minimum_quantity = update_data[
            "minimum_quantity"
        ]

    if "unit_cost" in update_data:
        material.unit_cost = update_data["unit_cost"]

    if "supplier_name" in update_data:
        material.supplier_name = update_data[
            "supplier_name"
        ]

    material.status = calculate_material_status(
        material.quantity,
        material.minimum_quantity,
    )

    material = update_material(
        db,
        material,
    )

    if (
        material.status != previous_status
        and material.status in {
            MaterialStatus.LOW_STOCK,
            MaterialStatus.OUT_OF_STOCK,
        }
    ):
        notify_material_stock_status(
            db,
            project,
            material,
            current_user,
        )

    return material


def remove_project_material(
    db: Session,
    project_id: UUID,
    material_id: UUID,
    current_user: User,
) -> None:
    material = get_project_material(
        db,
        project_id,
        material_id,
        current_user,
    )

    if current_user.role not in DELETE_ROLES:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to delete materials",
        )

    delete_material(
        db,
        material,
    )