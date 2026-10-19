
from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class ProjectOverviewReport(BaseModel):
    project_id: UUID
    project_name: str
    status: str
    progress_percentage: float
    budget: float
    actual_cost: float
    remaining_budget: float
    budget_utilization_percentage: float


class MilestoneAnalytics(BaseModel):
    total: int
    not_started: int
    in_progress: int
    completed: int
    on_hold: int
    overdue: int
    average_progress_percentage: float


class WorkerAnalytics(BaseModel):
    total: int
    active: int
    inactive: int
    attendance_records: int
    present: int
    absent: int
    half_day: int
    leave: int
    total_work_units: float


class WageAnalytics(BaseModel):
    total_records: int
    pending: int
    partially_paid: int
    paid: int
    gross_wages: float
    amount_paid: float
    outstanding_balance: float


class MaterialAnalytics(BaseModel):
    total_materials: int
    available: int
    low_stock: int
    out_of_stock: int
    inventory_value: float
    material_usage_records: int
    usage_by_unit: dict[str, float]
    total_usage_cost: float


class ProjectReportResponse(BaseModel):
    generated_at: datetime
    overview: ProjectOverviewReport
    milestones: MilestoneAnalytics
    workers: WorkerAnalytics
    wages: WageAnalytics
    materials: MaterialAnalytics

    model_config = ConfigDict(extra="forbid")
