from datetime import datetime
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, Field, model_validator

from app.models.material import MaterialStatus


class MaterialCreate(BaseModel):
    name: str = Field(min_length=2, max_length=150)
    category: str | None = Field(default=None, max_length=100)
    description: str | None = None
    unit: str = Field(min_length=1, max_length=50)
    quantity: Decimal = Field(default=Decimal("0"), ge=0)
    minimum_quantity: Decimal = Field(default=Decimal("0"), ge=0)
    unit_cost: Decimal = Field(default=Decimal("0"), ge=0)
    supplier_name: str | None = Field(default=None, max_length=150)

    @model_validator(mode="after")
    def normalize_values(self):
        self.name = self.name.strip()
        self.unit = self.unit.strip()

        if self.category is not None:
            self.category = self.category.strip() or None

        if self.description is not None:
            self.description = self.description.strip() or None

        if self.supplier_name is not None:
            self.supplier_name = self.supplier_name.strip() or None

        return self


class MaterialUpdate(BaseModel):
    name: str | None = Field(
        default=None,
        min_length=2,
        max_length=150,
    )
    category: str | None = Field(default=None, max_length=100)
    description: str | None = None
    unit: str | None = Field(
        default=None,
        min_length=1,
        max_length=50,
    )
    quantity: Decimal | None = Field(default=None, ge=0)
    minimum_quantity: Decimal | None = Field(default=None, ge=0)
    unit_cost: Decimal | None = Field(default=None, ge=0)
    supplier_name: str | None = Field(default=None, max_length=150)

    @model_validator(mode="after")
    def normalize_values(self):
        if self.name is not None:
            self.name = self.name.strip()

        if self.category is not None:
            self.category = self.category.strip() or None

        if self.description is not None:
            self.description = self.description.strip() or None

        if self.unit is not None:
            self.unit = self.unit.strip()

        if self.supplier_name is not None:
            self.supplier_name = self.supplier_name.strip() or None

        return self


class MaterialResponse(BaseModel):
    id: UUID
    project_id: UUID
    name: str
    category: str | None
    description: str | None
    unit: str
    quantity: Decimal
    minimum_quantity: Decimal
    unit_cost: Decimal
    supplier_name: str | None
    status: MaterialStatus
    created_by: UUID
    created_at: datetime
    updated_at: datetime

    model_config = {
        "from_attributes": True,
    }