
from decimal import Decimal
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.material import Material, MaterialStatus
from app.models.material_usage import MaterialUsage
from app.models.notification import Notification, NotificationType
from app.models.user import User, UserRole
from app.repositories.material_usage_repository import (
    create_material_usage,
    delete_material_usage,
    get_material_for_update,
    get_material_usage_by_id,
    get_material_usage_history,
    get_milestone_material_usage,
    get_project_material_usage,
    update_material_usage,
)
from app.schemas.material_usage import MaterialUsageCreate, MaterialUsageUpdate
from app.services.material_service import (
    calculate_material_status,
    get_project_material,
)
from app.services.milestone_service import get_project_milestone
from app.services.project_service import get_project


MANAGE_ROLES = {
    UserRole.CIVIL_ENGINEER,
    UserRole.CONTRACTOR,
    UserRole.ADMIN,
}

DELETE_ROLES = {
    UserRole.CIVIL_ENGINEER,
    UserRole.ADMIN,
}

MONEY = Decimal("0.01")


def validate_milestone(
    db: Session,
    project_id: UUID,
    milestone_id: UUID | None,
    current_user: User,
) -> None:
    if milestone_id is not None:
        get_project_milestone(
            db,
            project_id,
            milestone_id,
            current_user,
        )


def get_locked_material(
    db: Session,
    project_id: UUID,
    material_id: UUID,
) -> Material:
    material = get_material_for_update(
        db,
        project_id,
        material_id,
    )

    if material is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Material not found in this project",
        )

    return material


def validate_available_stock(
    available_quantity: Decimal,
    required_quantity: Decimal,
) -> None:
    if required_quantity > available_quantity:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Insufficient material stock",
        )


def update_stock_status(material: Material) -> None:
    material.status = calculate_material_status(
        material.quantity,
        material.minimum_quantity,
    )


def queue_stock_notifications(
    db: Session,
    project,
    material: Material,
    previous_status: MaterialStatus,
    current_user: User,
) -> None:
    if material.status == previous_status:
        return

    if material.status == MaterialStatus.AVAILABLE:
        return

    recipient_ids = {
        recipient_id
        for recipient_id in (
            project.civil_engineer_id,
            project.contractor_id,
        )
        if recipient_id is not None
        and recipient_id != current_user.id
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
        db.add(
            Notification(
                user_id=recipient_id,
                project_id=project.id,
                type=NotificationType.MATERIAL,
                title=title,
                message=message,
                related_entity_id=material.id,
            )
        )


def create_project_material_usage(
    db: Session,
    project_id: UUID,
    data: MaterialUsageCreate,
    current_user: User,
) -> MaterialUsage:
    project = get_project(
        db,
        project_id,
        current_user,
    )

    if current_user.role not in MANAGE_ROLES:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to record material usage",
        )

    validate_milestone(
        db,
        project.id,
        data.milestone_id,
        current_user,
    )

    try:
        material = get_locked_material(
            db,
            project.id,
            data.material_id,
        )

        previous_status = material.status
        available_quantity = Decimal(str(material.quantity))
        quantity_used = data.quantity_used

        validate_available_stock(
            available_quantity,
            quantity_used,
        )

        unit_cost = Decimal(str(material.unit_cost))

        total_cost = (
            quantity_used * unit_cost
        ).quantize(MONEY)

        material.quantity = available_quantity - quantity_used
        update_stock_status(material)

        usage = MaterialUsage(
            project_id=project.id,
            material_id=material.id,
            milestone_id=data.milestone_id,
            quantity_used=quantity_used,
            unit_cost=unit_cost,
            total_cost=total_cost,
            usage_date=data.usage_date,
            work_description=data.work_description,
            remarks=data.remarks,
            recorded_by=current_user.id,
        )

        usage = create_material_usage(
            db,
            usage,
        )

        db.add(material)

        queue_stock_notifications(
            db,
            project,
            material,
            previous_status,
            current_user,
        )

        db.commit()
        db.refresh(usage)

        return usage

    except Exception:
        db.rollback()
        raise


def list_project_material_usage(
    db: Session,
    project_id: UUID,
    current_user: User,
) -> list[MaterialUsage]:
    project = get_project(
        db,
        project_id,
        current_user,
    )

    return get_project_material_usage(
        db,
        project.id,
    )


def list_material_usage_history(
    db: Session,
    project_id: UUID,
    material_id: UUID,
    current_user: User,
) -> list[MaterialUsage]:
    project = get_project(
        db,
        project_id,
        current_user,
    )

    material = get_project_material(
        db,
        project.id,
        material_id,
        current_user,
    )

    return get_material_usage_history(
        db,
        project.id,
        material.id,
    )


def list_milestone_usage(
    db: Session,
    project_id: UUID,
    milestone_id: UUID,
    current_user: User,
) -> list[MaterialUsage]:
    project = get_project(
        db,
        project_id,
        current_user,
    )

    validate_milestone(
        db,
        project.id,
        milestone_id,
        current_user,
    )

    return get_milestone_material_usage(
        db,
        project.id,
        milestone_id,
    )


def get_project_material_usage_record(
    db: Session,
    project_id: UUID,
    material_usage_id: UUID,
    current_user: User,
) -> MaterialUsage:
    project = get_project(
        db,
        project_id,
        current_user,
    )

    usage = get_material_usage_by_id(
        db,
        material_usage_id,
    )

    if usage is None or usage.project_id != project.id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Material usage record not found",
        )

    return usage


def update_project_material_usage(
    db: Session,
    project_id: UUID,
    material_usage_id: UUID,
    data: MaterialUsageUpdate,
    current_user: User,
) -> MaterialUsage:
    project = get_project(
        db,
        project_id,
        current_user,
    )

    if current_user.role not in MANAGE_ROLES:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to update material usage",
        )

    update_data = data.model_dump(
        exclude_unset=True,
    )

    if "milestone_id" in update_data:
        validate_milestone(
            db,
            project.id,
            update_data["milestone_id"],
            current_user,
        )

    try:
        usage = get_project_material_usage_record(
            db,
            project.id,
            material_usage_id,
            current_user,
        )

        if (
            current_user.role == UserRole.CONTRACTOR
            and usage.recorded_by != current_user.id
        ):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You can only update your own material usage records",
            )

        material = get_locked_material(
            db,
            project.id,
            usage.material_id,
        )

        db.refresh(usage)

        previous_status = material.status
        previous_quantity = Decimal(str(usage.quantity_used))
        new_quantity = Decimal(
            str(update_data.get("quantity_used", previous_quantity))
        )

        available_quantity = Decimal(str(material.quantity))
        adjusted_stock = available_quantity + previous_quantity

        validate_available_stock(
            adjusted_stock,
            new_quantity,
        )

        material.quantity = adjusted_stock - new_quantity
        update_stock_status(material)

        usage.quantity_used = new_quantity
        usage.total_cost = (
            new_quantity * Decimal(str(usage.unit_cost))
        ).quantize(MONEY)

        for field in (
            "milestone_id",
            "usage_date",
            "work_description",
            "remarks",
        ):
            if field in update_data:
                setattr(
                    usage,
                    field,
                    update_data[field],
                )

        usage = update_material_usage(
            db,
            usage,
        )

        db.add(material)

        queue_stock_notifications(
            db,
            project,
            material,
            previous_status,
            current_user,
        )

        db.commit()
        db.refresh(usage)

        return usage

    except Exception:
        db.rollback()
        raise


def remove_project_material_usage(
    db: Session,
    project_id: UUID,
    material_usage_id: UUID,
    current_user: User,
) -> None:
    project = get_project(
        db,
        project_id,
        current_user,
    )

    if current_user.role not in DELETE_ROLES:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only civil engineers and admins can delete usage records",
        )

    try:
        usage = get_project_material_usage_record(
            db,
            project.id,
            material_usage_id,
            current_user,
        )

        material = get_locked_material(
            db,
            project.id,
            usage.material_id,
        )

        db.refresh(usage)

        previous_status = material.status

        material.quantity = (
            Decimal(str(material.quantity))
            + Decimal(str(usage.quantity_used))
        )

        update_stock_status(material)

        delete_material_usage(
            db,
            usage,
        )

        db.add(material)

        queue_stock_notifications(
            db,
            project,
            material,
            previous_status,
            current_user,
        )

        db.commit()

    except Exception:
        db.rollback()
        raise
