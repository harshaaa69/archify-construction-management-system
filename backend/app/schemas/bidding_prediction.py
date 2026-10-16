
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


NonNegativeQuantity = Annotated[
    float,
    Field(ge=0, allow_inf_nan=False),
]


class BiddingPredictionRequest(BaseModel):
    bid_year: int = Field(ge=2000, le=2100)
    bid_month: int = Field(ge=1, le=12)

    unique_pay_items: int = Field(ge=1)
    unique_categories: int = Field(ge=1)
    unique_units: int = Field(ge=1)

    quantity_TON: NonNegativeQuantity
    quantity_CY: NonNegativeQuantity
    quantity_LF: NonNegativeQuantity
    quantity_SY: NonNegativeQuantity
    quantity_SF: NonNegativeQuantity
    quantity_LBS: NonNegativeQuantity
    quantity_EACH: NonNegativeQuantity

    primary_location: str = Field(min_length=1)
    job_category_description: str = Field(min_length=1)

    model_config = ConfigDict(extra="forbid")

    @field_validator(
        "primary_location",
        "job_category_description",
    )
    @classmethod
    def validate_category(cls, value: str) -> str:
        value = value.strip()

        if not value:
            raise ValueError("This field cannot be empty")

        return value

    @model_validator(mode="after")
    def validate_project_counts(self):
        if self.unique_categories > self.unique_pay_items:
            raise ValueError(
                "unique_categories cannot exceed unique_pay_items"
            )

        if self.unique_units > self.unique_pay_items:
            raise ValueError(
                "unique_units cannot exceed unique_pay_items"
            )

        return self


class BiddingPredictionResponse(BaseModel):
    estimated_bid: float
    model_name: str
    model_version: str
    currency: str
    model_status: str
    disclaimer: str

    model_config = ConfigDict(extra="forbid")
