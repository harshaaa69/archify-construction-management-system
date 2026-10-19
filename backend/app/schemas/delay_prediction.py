
from typing import Annotated

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    field_validator,
)


NonNegativeNumber = Annotated[
    float,
    Field(ge=0, allow_inf_nan=False),
]


class DelayPredictionRequest(BaseModel):
    Planned_Duration_Months: int = Field(gt=0)
    Project_Progress_Percent: float = Field(ge=0, le=100)
    Budget_Million_DZD: NonNegativeNumber
    Cost_Used_Percent: NonNegativeNumber
    Number_of_Workers: int = Field(ge=0)
    Safety_Incidents: int = Field(ge=0)

    Project_Type: str = Field(min_length=1)
    Region: str = Field(min_length=1)
    Material_Availability: str = Field(min_length=1)
    Equipment_Availability: str = Field(min_length=1)
    Weather_Risk: str = Field(min_length=1)
    Supplier_Delay: str = Field(min_length=1)
    Project_Complexity: str = Field(min_length=1)

    model_config = ConfigDict(extra="forbid")

    @field_validator(
        "Project_Type",
        "Region",
        "Material_Availability",
        "Equipment_Availability",
        "Weather_Risk",
        "Supplier_Delay",
        "Project_Complexity",
    )
    @classmethod
    def clean_category(cls, value: str) -> str:
        value = value.strip()

        if not value:
            raise ValueError("Category cannot be empty")

        return value


class DelayPredictionResponse(BaseModel):
    delay_risk: str
    delay_probability: float
    risk_percentage: float
    model_name: str
    model_version: str
    model_status: str
    disclaimer: str

    model_config = ConfigDict(extra="forbid")
