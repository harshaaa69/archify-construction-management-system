
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class ResidentialPredictionRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    city: str = Field(min_length=2, max_length=100)
    built_up_area_sqft: float = Field(gt=0)
    rate_per_sqft_inr: float = Field(gt=0)
    floors: int = Field(default=1, ge=1)
    contingency_percent: float = Field(default=5, ge=0, le=100)
    additional_cost_inr: float = Field(default=0, ge=0)


class ResidentialPredictionResponse(BaseModel):
    city: str
    built_up_area_sqft: float
    floors: int
    rate_per_sqft_inr: float
    base_construction_cost_inr: float
    additional_cost_inr: float
    contingency_percent: float
    contingency_amount_inr: float
    estimated_total_cost_inr: float
    currency: Literal["INR"]
    estimation_method: str
    rate_source: str
    model_status: str
    disclaimer: str
