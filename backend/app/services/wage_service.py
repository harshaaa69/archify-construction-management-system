from decimal import Decimal
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.attendance import Attendance
from app.models.notification import NotificationType
from app.models.user import User, UserRole
from app.models.wage import Wage, WageStatus
from app.repositories.wage_repository import (
    create_wage,
    get_existing_wage_for_period,
    get_project_wages,
    get_wage_by_id,
    get_worker_wages,
    update_wage,
)
from app.schemas.notification import NotificationCreate
from app.schemas.wage import WageCreate, WageUpdate
from app.services.notification_service import create_user_notification
from app.services.project_service import get_project
from app.services.worker_service import get_project_worker


MANAGE_ROLES = {
    UserRole.CIVIL_ENGINEER,
    UserRole.CONTRACTOR,
    UserRole.ADMIN,
}


def calculate_wage_status(
    gross_wage: Decimal,
    amount_paid: Decimal,
) -> WageStatus:
    if amount_paid <= 0:
        return WageStatus.PENDING

    if amount_paid < gross_wage:
        return WageStatus.PARTIALLY_PAID

    return WageStatus.PAID


def calculate_work_units(
    db: Session,
    worker_id: UUID,
    period_start,
    period_end,
) -> Decimal:
    statement = select(
        func.coalesce(
            func.sum(Attendance.work_units),
            0,
        )
    ).where(
        Attendance.worker_id == worker_id,
        Attendance.attendance_date >= period_start,
        Attendance.attendance_date <= period_end,
    )

    result = db.scalar(statement)

    return Decimal(str(result or 0))


def notify_wage_status(
    db: Session,
    project,
    wage: Wage,
    current_user: User,
    title: str,
    message: str,
) -> None:
    possible_recipient_ids = [
        project.client_id,
        project.civil_engineer_id,
    ]

    recipient_ids = {
        recipient_id
        for recipient_id in possible_recipient_ids
        if (
            recipient_id is not None
            and recipient_id != current_user.id
        )
    }

    for recipient_id in recipient_ids:
        create_user_notification(
            db,
            NotificationCreate(
                user_id=recipient_id,
                project_id=project.id,
                type=NotificationType.WAGE,
                title=title,
                message=message,
                related_entity_id=wage.id,
            ),
        )


def create_project_wage(
    db: Session,
    project_id: UUID,
    data: WageCreate,
    current_user: User,
) -> Wage:
    project = get_project(
        db,
        project_id,
        current_user,
    )

    if current_user.role not in MANAGE_ROLES:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to generate wages",
        )

    worker = get_project_worker(
        db,
        project.id,
        data.worker_id,
        current_user,
    )

    existing_wage = get_existing_wage_for_period(
        db,
        worker.id,
        data.period_start,
        data.period_end,
    )

    if existing_wage is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Wage record already exists for this worker and period",
        )

    total_work_units = calculate_work_units(
        db,
        worker.id,
        data.period_start,
        data.period_end,
    )

    daily_wage = Decimal(
        str(worker.daily_wage)
    )

    gross_wage = (
        total_work_units * daily_wage
    ).quantize(
        Decimal("0.01")
    )

    amount_paid = Decimal(
        str(data.amount_paid)
    ).quantize(
        Decimal("0.01")
    )

    if amount_paid > gross_wage:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Amount paid cannot exceed gross wage",
        )

    balance_amount = (
        gross_wage - amount_paid
    ).quantize(
        Decimal("0.01")
    )

    wage_status = calculate_wage_status(
        gross_wage,
        amount_paid,
    )

    wage = Wage(
        project_id=project.id,
        worker_id=worker.id,
        period_start=data.period_start,
        period_end=data.period_end,
        total_work_units=total_work_units,
        daily_wage=daily_wage,
        gross_wage=gross_wage,
        amount_paid=amount_paid,
        balance_amount=balance_amount,
        status=wage_status,
        payment_date=data.payment_date,
        remarks=data.remarks,
        created_by=current_user.id,
    )

    wage = create_wage(
        db,
        wage,
    )

    notify_wage_status(
        db,
        project,
        wage,
        current_user,
        "Wage generated",
        (
            f"A wage record of ₹{wage.gross_wage} "
            f"has been generated for the worker."
        ),
    )

    return wage


def list_project_wages(
    db: Session,
    project_id: UUID,
    current_user: User,
) -> list[Wage]:
    project = get_project(
        db,
        project_id,
        current_user,
    )

    return get_project_wages(
        db,
        project.id,
    )


def list_worker_wages(
    db: Session,
    project_id: UUID,
    worker_id: UUID,
    current_user: User,
) -> list[Wage]:
    project = get_project(
        db,
        project_id,
        current_user,
    )

    worker = get_project_worker(
        db,
        project.id,
        worker_id,
        current_user,
    )

    return get_worker_wages(
        db,
        project.id,
        worker.id,
    )


def get_project_wage(
    db: Session,
    project_id: UUID,
    wage_id: UUID,
    current_user: User,
) -> Wage:
    project = get_project(
        db,
        project_id,
        current_user,
    )

    wage = get_wage_by_id(
        db,
        wage_id,
    )

    if (
        wage is None
        or wage.project_id != project.id
    ):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Wage record not found",
        )

    return wage


def update_project_wage(
    db: Session,
    project_id: UUID,
    wage_id: UUID,
    data: WageUpdate,
    current_user: User,
) -> Wage:
    project = get_project(
        db,
        project_id,
        current_user,
    )

    wage = get_project_wage(
        db,
        project_id,
        wage_id,
        current_user,
    )

    if current_user.role not in MANAGE_ROLES:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to update wages",
        )

    previous_status = wage.status

    update_data = data.model_dump(
        exclude_unset=True,
    )

    if "amount_paid" in update_data:
        amount_paid = Decimal(
            str(update_data["amount_paid"])
        ).quantize(
            Decimal("0.01")
        )

        if amount_paid > wage.gross_wage:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Amount paid cannot exceed gross wage",
            )

        wage.amount_paid = amount_paid

        wage.balance_amount = (
            wage.gross_wage - amount_paid
        ).quantize(
            Decimal("0.01")
        )

        wage.status = calculate_wage_status(
            wage.gross_wage,
            amount_paid,
        )

    if "payment_date" in update_data:
        wage.payment_date = update_data[
            "payment_date"
        ]

    if "remarks" in update_data:
        wage.remarks = update_data[
            "remarks"
        ]

    wage = update_wage(
        db,
        wage,
    )

    if wage.status != previous_status:
        if wage.status == WageStatus.PARTIALLY_PAID:
            notify_wage_status(
                db,
                project,
                wage,
                current_user,
                "Wage partially paid",
                (
                    f"₹{wage.amount_paid} has been paid. "
                    f"Remaining balance is ₹{wage.balance_amount}."
                ),
            )

        elif wage.status == WageStatus.PAID:
            notify_wage_status(
                db,
                project,
                wage,
                current_user,
                "Wage payment completed",
                (
                    f"The wage payment of ₹{wage.gross_wage} "
                    f"has been completed."
                ),
            )

    return wage