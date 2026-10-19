
import csv
import io
from collections import defaultdict
from datetime import date, datetime, timezone
from decimal import Decimal
from uuid import UUID

from fastapi.responses import Response
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.attendance import Attendance
from app.models.material import Material
from app.models.material_usage import MaterialUsage
from app.models.milestone import Milestone
from app.models.user import User
from app.models.wage import Wage
from app.models.worker import Worker
from app.schemas.reports import (
    MaterialAnalytics,
    MilestoneAnalytics,
    ProjectOverviewReport,
    ProjectReportResponse,
    WageAnalytics,
    WorkerAnalytics,
)
from app.services.project_service import get_project


def number(value):
    if value is None:
        return 0.0

    return float(value)


def status_value(value):
    if value is None:
        return ""

    return str(getattr(value, "value", value))


def count_status(records, expected):
    return sum(
        1
        for record in records
        if status_value(record.status) == expected
    )


def report_money(value):
    return round(float(value), 2)


def create_project_report(
    db: Session,
    project_id: UUID,
    current_user: User,
) -> ProjectReportResponse:
    project = get_project(db, project_id, current_user)

    milestones = db.scalars(
        select(Milestone).where(
            Milestone.project_id == project.id
        )
    ).all()

    workers = db.scalars(
        select(Worker).where(
            Worker.project_id == project.id
        )
    ).all()

    attendance = db.scalars(
        select(Attendance).where(
            Attendance.project_id == project.id
        )
    ).all()

    wages = db.scalars(
        select(Wage).where(
            Wage.project_id == project.id
        )
    ).all()

    materials = db.scalars(
        select(Material).where(
            Material.project_id == project.id
        )
    ).all()

    usage_records = db.scalars(
        select(MaterialUsage).where(
            MaterialUsage.project_id == project.id
        )
    ).all()

    budget = number(project.budget)
    actual_cost = number(project.actual_cost)

    budget_utilization = (
        actual_cost / budget * 100
        if budget > 0
        else 0.0
    )

    today = date.today()
    overdue_count = 0

    for milestone in milestones:
        if milestone.due_date is None:
            continue

        due_date = milestone.due_date

        if isinstance(due_date, datetime):
            due_date = due_date.date()

        if (
            due_date < today
            and status_value(milestone.status) != "completed"
        ):
            overdue_count += 1

    average_progress = (
        sum(
            number(item.progress_percentage)
            for item in milestones
        ) / len(milestones)
        if milestones
        else 0.0
    )

    gross_wages = sum(
        (
            Decimal(str(item.gross_wage or 0))
            for item in wages
        ),
        Decimal("0"),
    )

    paid_wages = sum(
        (
            Decimal(str(item.amount_paid or 0))
            for item in wages
        ),
        Decimal("0"),
    )

    outstanding_wages = sum(
        (
            Decimal(str(item.balance_amount or 0))
            for item in wages
        ),
        Decimal("0"),
    )

    inventory_value = sum(
        (
            Decimal(str(item.quantity or 0))
            * Decimal(str(item.unit_cost or 0))
            for item in materials
        ),
        Decimal("0"),
    )

    usage_cost = sum(
        (
            Decimal(str(item.total_cost or 0))
            for item in usage_records
        ),
        Decimal("0"),
    )

    material_units = {
        item.id: item.unit
        for item in materials
    }

    usage_by_unit = defaultdict(lambda: Decimal("0"))

    for item in usage_records:
        unit = material_units.get(item.material_id)

        if not unit:
            unit = "unknown"

        usage_by_unit[unit] += Decimal(
            str(item.quantity_used or 0)
        )

    usage_totals = {
        unit: round(float(quantity), 2)
        for unit, quantity in sorted(
            usage_by_unit.items()
        )
    }

    overview_report = ProjectOverviewReport(
        project_id=project.id,
        project_name=project.name,
        status=status_value(project.status),
        progress_percentage=number(
            project.progress_percentage
        ),
        budget=report_money(budget),
        actual_cost=report_money(actual_cost),
        remaining_budget=report_money(
            budget - actual_cost
        ),
        budget_utilization_percentage=round(
            budget_utilization, 2
        ),
    )

    milestone_report = MilestoneAnalytics(
        total=len(milestones),
        not_started=count_status(
            milestones, "not_started"
        ),
        in_progress=count_status(
            milestones, "in_progress"
        ),
        completed=count_status(
            milestones, "completed"
        ),
        on_hold=count_status(
            milestones, "on_hold"
        ),
        overdue=overdue_count,
        average_progress_percentage=round(
            average_progress, 2
        ),
    )

    worker_report = WorkerAnalytics(
        total=len(workers),
        active=count_status(workers, "active"),
        inactive=count_status(workers, "inactive"),
        attendance_records=len(attendance),
        present=count_status(attendance, "present"),
        absent=count_status(attendance, "absent"),
        half_day=count_status(
            attendance, "half_day"
        ),
        leave=count_status(attendance, "leave"),
        total_work_units=round(
            sum(
                number(item.work_units)
                for item in attendance
            ),
            2,
        ),
    )

    wage_report = WageAnalytics(
        total_records=len(wages),
        pending=count_status(wages, "pending"),
        partially_paid=count_status(
            wages, "partially_paid"
        ),
        paid=count_status(wages, "paid"),
        gross_wages=report_money(gross_wages),
        amount_paid=report_money(paid_wages),
        outstanding_balance=report_money(
            outstanding_wages
        ),
    )

    material_report = MaterialAnalytics(
        total_materials=len(materials),
        available=count_status(
            materials, "available"
        ),
        low_stock=count_status(
            materials, "low_stock"
        ),
        out_of_stock=count_status(
            materials, "out_of_stock"
        ),
        inventory_value=report_money(
            inventory_value
        ),
        material_usage_records=len(
            usage_records
        ),
        usage_by_unit=usage_totals,
        total_usage_cost=report_money(
            usage_cost
        ),
    )

    return ProjectReportResponse(
        generated_at=datetime.now(timezone.utc),
        overview=overview_report,
        milestones=milestone_report,
        workers=worker_report,
        wages=wage_report,
        materials=material_report,
    )


def safe_csv_value(value):
    text = str(value if value is not None else "")

    if text.startswith(
        ("=", "+", "-", "@", "\t", "\r", "\n")
    ):
        return "'" + text

    return text


def export_project_report_csv(
    db: Session,
    project_id: UUID,
    current_user: User,
) -> Response:
    report = create_project_report(
        db, project_id, current_user
    )

    output = io.StringIO()
    writer = csv.writer(output)

    writer.writerow(["section", "metric", "value"])

    report_data = report.model_dump(mode="json")

    for section, values in report_data.items():
        if isinstance(values, dict):
            for metric, value in values.items():
                if section == "materials" and metric == "usage_by_unit":
                    for unit, quantity in value.items():
                        writer.writerow(
                            [
                                "materials",
                                safe_csv_value(f"usage_{unit}"),
                                safe_csv_value(quantity),
                            ]
                        )
                else:
                    writer.writerow(
                        [
                            safe_csv_value(section),
                            safe_csv_value(metric),
                            safe_csv_value(value),
                        ]
                    )
        else:
            writer.writerow(
                [
                    "report",
                    safe_csv_value(section),
                    safe_csv_value(values),
                ]
            )

    return Response(
        content=output.getvalue(),
        media_type="text/csv; charset=utf-8",
        headers={
            "Content-Disposition": (
                f'attachment; filename="archify_project_{project_id}_report.csv"'
            )
        },
    )
