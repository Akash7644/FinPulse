"""Pydantic schemas for financial assessment, prediction, AI report, and chat."""

from typing import Dict, List, Literal, Optional
from pydantic import BaseModel, Field, model_validator


DEPARTMENTS = (
    "Sales",
    "IT",
    "Operations",
    "Finance",
    "Marketing",
    "Data Science",
    "HR",
    "Customer Support",
    "Cyber Security",
    "Product Management",
)

DepartmentType = Literal[
    "Sales",
    "IT",
    "Operations",
    "Finance",
    "Marketing",
    "Data Science",
    "HR",
    "Customer Support",
    "Cyber Security",
    "Product Management",
]


class AssessmentInput(BaseModel):
    """Employee financial input matching the original Streamlit form."""

    age: int = Field(default=30, ge=22, le=60, description="Employee age (22-60)")
    years_of_experience: int = Field(
        default=5, ge=0, le=38, description="Years of work experience (0-38)"
    )
    department: DepartmentType = Field(default="IT", description="Employee department")

    monthly_salary: float = Field(
        default=90000.0,
        ge=35000.0,
        le=220000.0,
        description="Gross monthly salary in INR (35,000 - 220,000)",
    )
    income_tax: float = Field(default=5000.0, ge=0.0)
    pf_contribution: float = Field(default=5000.0, ge=0.0)
    insurance_deduction: float = Field(default=2000.0, ge=0.0)
    other_deductions: float = Field(default=1500.0, ge=0.0)

    rent_expense: float = Field(default=10000.0, ge=0.0)
    grocery_expense: float = Field(default=10000.0, ge=0.0)
    emi_or_loan_payment: float = Field(default=5000.0, ge=0.0)
    entertainment_expense: float = Field(default=5000.0, ge=0.0)
    other_expenses: float = Field(default=4000.0, ge=0.0)

    savings_amount: float = Field(default=15000.0, ge=0.0)
    investments: float = Field(default=5000.0, ge=0.0)

    @model_validator(mode="after")
    def validate_business_rules(self) -> "AssessmentInput":
        if self.years_of_experience > self.age - 18:
            raise ValueError(
                "Please enter a valid combination of age and years of experience."
            )

        total_deductions = (
            self.income_tax
            + self.pf_contribution
            + self.insurance_deduction
            + self.other_deductions
        )
        if total_deductions > self.monthly_salary:
            raise ValueError(
                "Total deductions cannot be greater than your monthly salary."
            )

        net_salary = self.monthly_salary - total_deductions
        total_expenditure = (
            self.rent_expense
            + self.grocery_expense
            + self.emi_or_loan_payment
            + self.entertainment_expense
            + self.other_expenses
        )
        if total_expenditure > net_salary:
            raise ValueError(
                "Your total monthly expenses cannot be greater than your in-hand salary."
            )

        disposable_income = net_salary - total_expenditure
        if self.savings_amount + self.investments > disposable_income:
            raise ValueError(
                "Savings and investments cannot be greater than the money left after your monthly expenses."
            )

        return self


class CalculatedMetrics(BaseModel):
    """Exact financial metrics calculated as in app.py."""

    total_deductions: float
    net_salary: float
    total_expenditure: float
    disposable_income: float
    total_savings_investments: float
    expense_ratio: float
    savings_ratio: float
    investment_ratio: float
    emi_ratio: float
    combined_savings_rate: float
    debt_burden_index: float
    investment_to_savings_ratio: float
    remaining_money: float


class ValidationResponse(BaseModel):
    """Response for /api/assessment/validate."""

    valid: bool
    metrics: CalculatedMetrics


class PredictionResult(BaseModel):
    """XGBoost prediction result."""

    prediction: str
    confidence: float
    probabilities: Dict[str, float]


class PredictResponse(BaseModel):
    """Response for /api/assessment/predict."""

    prediction_result: PredictionResult
    metrics: CalculatedMetrics
    model_features_payload: Dict[str, float | int | str]


class ReportRequest(BaseModel):
    """Request for /api/assessment/report."""

    assessment: AssessmentInput
    prediction_result: Optional[PredictionResult] = None


class ReportSection(BaseModel):
    """Parsed section of the 6-section AI financial report."""

    id: str
    number: int
    title: str
    content: str


class ReportResponse(BaseModel):
    """Response for /api/assessment/report."""

    raw_markdown: str
    sections: List[ReportSection]
    prediction_result: PredictionResult
    metrics: CalculatedMetrics


class ChatHistoryItem(BaseModel):
    """Single message in chat history."""

    role: Literal["user", "assistant"]
    content: str


class ChatMessageRequest(BaseModel):
    """Request for /api/chat/message."""

    message: str = Field(..., min_length=1, max_length=2000)
    history: List[ChatHistoryItem] = Field(default_factory=list)
    assessment: Optional[AssessmentInput] = None
    prediction_result: Optional[PredictionResult] = None
    report_markdown: Optional[str] = None


class ChatMessageResponse(BaseModel):
    """Response for /api/chat/message."""

    reply: str
