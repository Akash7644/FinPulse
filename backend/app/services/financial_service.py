"""Financial calculation, ML prediction, AI report, and chat services."""

import json
import os
import re
import sys
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

from dotenv import load_dotenv
from langchain_core.output_parsers import StrOutputParser
from langchain_core.prompts import ChatPromptTemplate
from langchain_google_genai import ChatGoogleGenerativeAI

from app.core.config import PROJECT_ROOT, settings
from app.schemas.assessment import (
    AssessmentInput,
    CalculatedMetrics,
    ChatHistoryItem,
    PredictionResult,
    ReportSection,
)

# Ensure project root is on sys.path so `financial_ai` can be imported cleanly
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

# Load environment variables before importing financial_ai modules
load_dotenv(dotenv_path=PROJECT_ROOT / ".env")
load_dotenv(dotenv_path=PROJECT_ROOT / "financial_ai" / ".env")

from financial_ai.predictor import final_features, predict_financial_health  # noqa: E402


class AIServiceUnavailableError(RuntimeError):
    """Raised when Gemini API is not configured or unavailable."""


def calculate_financial_metrics(data: AssessmentInput) -> CalculatedMetrics:
    """Compute financial metrics using the exact formulas from the original app.py."""
    total_deductions = (
        data.income_tax
        + data.pf_contribution
        + data.insurance_deduction
        + data.other_deductions
    )
    net_salary = data.monthly_salary - total_deductions

    total_expenditure = (
        data.rent_expense
        + data.grocery_expense
        + data.emi_or_loan_payment
        + data.entertainment_expense
        + data.other_expenses
    )

    disposable_income = net_salary - total_expenditure
    total_savings_investments = data.savings_amount + data.investments

    if net_salary > 0:
        expense_ratio = total_expenditure / net_salary
        savings_ratio = data.savings_amount / net_salary
        investment_ratio = data.investments / net_salary
        emi_ratio = data.emi_or_loan_payment / net_salary
    else:
        expense_ratio = 0.0
        savings_ratio = 0.0
        investment_ratio = 0.0
        emi_ratio = 0.0

    debt_burden_index = (
        round(data.emi_or_loan_payment / data.monthly_salary, 3)
        if data.monthly_salary > 0
        else 0.0
    )
    investment_to_savings_ratio = (
        round(data.investments / data.savings_amount, 3)
        if data.savings_amount > 0
        else 0.0
    )
    remaining_money = max(disposable_income - data.savings_amount - data.investments, 0.0)
    combined_savings_rate = savings_ratio + investment_ratio

    return CalculatedMetrics(
        total_deductions=total_deductions,
        net_salary=net_salary,
        total_expenditure=total_expenditure,
        disposable_income=disposable_income,
        total_savings_investments=total_savings_investments,
        expense_ratio=expense_ratio,
        savings_ratio=savings_ratio,
        investment_ratio=investment_ratio,
        emi_ratio=emi_ratio,
        combined_savings_rate=combined_savings_rate,
        debt_burden_index=debt_burden_index,
        investment_to_savings_ratio=investment_to_savings_ratio,
        remaining_money=remaining_money,
    )


def build_employee_data_payload(
    data: AssessmentInput, metrics: CalculatedMetrics
) -> Dict[str, Any]:
    """Build the exact feature dictionary expected by financial_ai/predictor.py."""
    employee_data: Dict[str, Any] = {
        "Age": data.age,
        "Years_of_Experience": data.years_of_experience,
        "Department": data.department,
        "Monthly_Salary": data.monthly_salary,
        "Income_Tax": data.income_tax,
        "PF_Contribution": data.pf_contribution,
        "Insurance_Deduction": data.insurance_deduction,
        "Other_Deductions": data.other_deductions,
        "Net_Salary": metrics.net_salary,
        "Rent_Expense": data.rent_expense,
        "Grocery_Expense": data.grocery_expense,
        "EMI_or_Loan_Payment": data.emi_or_loan_payment,
        "Entertainment_Expense": data.entertainment_expense,
        "Other_Expenses": data.other_expenses,
        "Total_Expenditure": metrics.total_expenditure,
        "Savings_Amount": data.savings_amount,
        "Investments": data.investments,
        "Disposable_Income": metrics.disposable_income,
        "Debt_Burden_Index": metrics.debt_burden_index,
        "Investment_to_Savings_Ratio": metrics.investment_to_savings_ratio,
    }

    missing = [f for f in final_features if f not in employee_data]
    if missing:
        raise ValueError(f"Missing model features: {missing}")

    return employee_data


def run_prediction(
    data: AssessmentInput,
) -> Tuple[PredictionResult, CalculatedMetrics, Dict[str, Any]]:
    """Run the existing XGBoost prediction pipeline."""
    metrics = calculate_financial_metrics(data)
    employee_data = build_employee_data_payload(data, metrics)
    raw_result = predict_financial_health(employee_data)
    prediction_result = PredictionResult(
        prediction=str(raw_result["prediction"]),
        confidence=float(raw_result["confidence"]),
        probabilities={
            str(k): float(v) for k, v in raw_result.get("probabilities", {}).items()
        },
    )
    return prediction_result, metrics, employee_data


def _get_gemini_api_key() -> str:
    api_key = os.getenv("GEMINI_API_KEY") or settings.GEMINI_API_KEY
    if not api_key:
        raise AIServiceUnavailableError(
            "Gemini API key is not configured on the server."
        )
    return api_key


def parse_report_sections(markdown_text: str) -> List[ReportSection]:
    """Parse the 6-section markdown report into structured UI sections."""
    canonical_titles = [
        (1, "quick-snapshot", "Quick Snapshot"),
        (2, "where-your-money-goes", "Where Your Money Goes"),
        (3, "whats-working-well", "What's Working Well"),
        (4, "what-needs-attention", "What Needs Attention"),
        (5, "simple-next-steps", "Simple Next Steps"),
        (6, "in-short", "In Short"),
    ]

    heading_pattern = re.compile(
        r"^(?:#{1,4}\s*)?(?:\*{0,2})\s*(\d+)\.\s+([^\n*]+?)(?:\*{0,2})\s*$",
        re.MULTILINE,
    )
    matches = list(heading_pattern.finditer(markdown_text))

    if not matches:
        return [
            ReportSection(
                id="quick-snapshot",
                number=1,
                title="Financial Health Report",
                content=markdown_text.strip(),
            )
        ]

    parsed: Dict[int, ReportSection] = {}
    for idx, match in enumerate(matches):
        num = int(match.group(1))
        raw_title = match.group(2).strip().rstrip(":")
        start = match.end()
        end = matches[idx + 1].start() if idx + 1 < len(matches) else len(markdown_text)
        body = markdown_text[start:end].strip()

        matched_meta = next((item for item in canonical_titles if item[0] == num), None)
        sec_id = matched_meta[1] if matched_meta else f"section-{num}"
        sec_title = matched_meta[2] if matched_meta else raw_title.title()

        parsed[num] = ReportSection(
            id=sec_id,
            number=num,
            title=sec_title,
            content=body,
        )

    return [parsed[k] for k in sorted(parsed.keys())]


def _get_model_candidates() -> List[str]:
    primary = os.getenv("GEMINI_MODEL") or settings.GEMINI_MODEL
    candidates = [primary] + [
        m for m in settings.GEMINI_FALLBACK_MODELS if m != primary
    ]
    return candidates


def _invoke_with_fallback(prompt: ChatPromptTemplate, variables: Dict[str, Any], api_key: str) -> str:
    """Invoke Gemini with automatic fallback across configured model candidates."""
    last_exc: Optional[Exception] = None
    for model_name in _get_model_candidates():
        try:
            llm = ChatGoogleGenerativeAI(
                model=model_name,
                google_api_key=api_key,
            )
            chain = prompt | llm | StrOutputParser()
            return chain.invoke(variables)
        except Exception as exc:
            last_exc = exc
            err_lower = str(exc).lower()
            if any(
                token in err_lower
                for token in ("429", "resource_exhausted", "quota", "404", "not_found", "not found")
            ):
                continue
            raise
    if last_exc is not None:
        raise last_exc
    raise AIServiceUnavailableError("No Gemini model candidates available.")


def generate_ai_report(
    data: AssessmentInput,
    prediction_result: Optional[PredictionResult] = None,
) -> Tuple[str, List[ReportSection], PredictionResult, CalculatedMetrics]:
    """Generate the 6-section AI report using existing financial_ai/langchain.py."""
    api_key = _get_gemini_api_key()

    metrics = calculate_financial_metrics(data)
    employee_data = build_employee_data_payload(data, metrics)

    if prediction_result is None:
        prediction_result, metrics, employee_data = run_prediction(data)

    # Import existing prompt & function from financial_ai/langchain.py
    from financial_ai.langchain import report_prompt

    llm_profile = {
        "employee_data": employee_data,
        "xgboost_prediction": prediction_result.prediction,
        "prediction_confidence": prediction_result.confidence,
        "class_probabilities": prediction_result.probabilities,
        "calculated_metrics": {
            "Total_Expenditure": metrics.total_expenditure,
            "Disposable_Income": metrics.disposable_income,
            "Expense_Ratio": metrics.expense_ratio,
            "Savings_Ratio": metrics.savings_ratio,
            "Investment_Ratio": metrics.investment_ratio,
            "EMI_Ratio": metrics.emi_ratio,
            "Debt_Burden_Index": metrics.debt_burden_index,
            "Investment_to_Savings_Ratio": metrics.investment_to_savings_ratio,
        },
    }

    variables = {
        "employee_data": json.dumps(llm_profile["employee_data"], indent=2),
        "prediction": prediction_result.prediction,
        "confidence": prediction_result.confidence,
        "probabilities": json.dumps(prediction_result.probabilities, indent=2),
        "calculated_metrics": json.dumps(llm_profile["calculated_metrics"], indent=2),
    }

    raw_markdown = _invoke_with_fallback(report_prompt, variables, api_key)
    sections = parse_report_sections(raw_markdown)
    return raw_markdown, sections, prediction_result, metrics


_CHAT_SYSTEM_PROMPT = """
You are FinPulse AI, a friendly, plain-language employee financial health assistant.

STRICT SAFETY & ACCURACY RULES:
1. NEVER invent user financial numbers, income, expenses, savings, investments, or debts.
2. NEVER contradict, change, or override the XGBoost financial health prediction if one is provided.
3. NEVER recommend specific financial products, stocks, mutual funds, schemes, banks, or companies.
4. NEVER guarantee investment returns or financial outcomes.
5. Make clear when appropriate that your guidance is educational and informational only, not professional financial advice.
6. Keep answers concise, structured, and easy to understand for someone without a finance background.
7. Base every observation on the provided employee financial data, calculated metrics, XGBoost prediction, and report context. If no assessment has been run yet, explain that clearly and invite the user to complete their Financial Assessment.

EMPLOYEE FINANCIAL CONTEXT:
{context_block}
"""


def generate_chat_reply(
    message: str,
    history: List[ChatHistoryItem],
    assessment: Optional[AssessmentInput] = None,
    prediction_result: Optional[PredictionResult] = None,
    report_markdown: Optional[str] = None,
) -> str:
    """Generate a context-aware chat reply via LangChain + Gemini."""
    api_key = _get_gemini_api_key()

    context_parts: List[str] = []
    if assessment is not None:
        metrics = calculate_financial_metrics(assessment)
        context_parts.append(
            f"Employee Profile: Age {assessment.age}, Experience {assessment.years_of_experience} yrs, "
            f"Department {assessment.department}.\n"
            f"Income & Deductions: Gross Monthly Salary ₹{assessment.monthly_salary:,.0f}, "
            f"Total Deductions ₹{metrics.total_deductions:,.0f} "
            f"(Tax ₹{assessment.income_tax:,.0f}, PF ₹{assessment.pf_contribution:,.0f}, "
            f"Insurance ₹{assessment.insurance_deduction:,.0f}, Other ₹{assessment.other_deductions:,.0f}), "
            f"In-Hand (Net) Salary ₹{metrics.net_salary:,.0f}.\n"
            f"Monthly Expenses: Total ₹{metrics.total_expenditure:,.0f} "
            f"(Rent ₹{assessment.rent_expense:,.0f}, Groceries ₹{assessment.grocery_expense:,.0f}, "
            f"EMI/Loan ₹{assessment.emi_or_loan_payment:,.0f}, Entertainment ₹{assessment.entertainment_expense:,.0f}, "
            f"Other ₹{assessment.other_expenses:,.0f}).\n"
            f"Savings & Investments: Savings ₹{assessment.savings_amount:,.0f}, "
            f"Investments ₹{assessment.investments:,.0f}, "
            f"Disposable Income (after expenses) ₹{metrics.disposable_income:,.0f}, "
            f"Unallocated Remaining Money ₹{metrics.remaining_money:,.0f}.\n"
            f"Ratios: Expense Ratio {metrics.expense_ratio:.1%}, Savings Ratio {metrics.savings_ratio:.1%}, "
            f"Investment Ratio {metrics.investment_ratio:.1%}, EMI Ratio {metrics.emi_ratio:.1%}, "
            f"Debt Burden Index {metrics.debt_burden_index:.1%}, "
            f"Investment-to-Savings Ratio {metrics.investment_to_savings_ratio:.2f}."
        )
    else:
        context_parts.append("No employee assessment data has been submitted yet.")

    if prediction_result is not None:
        probs_str = ", ".join(
            f"{k}: {v:.1%}" for k, v in prediction_result.probabilities.items()
        )
        context_parts.append(
            f"XGBoost Prediction (SOURCE OF TRUTH): {prediction_result.prediction} "
            f"(Model Confidence: {prediction_result.confidence:.1%}; Class Probabilities: {probs_str})."
        )

    if report_markdown:
        trimmed_report = report_markdown[:3000]
        context_parts.append(f"AI Financial Report Context:\n{trimmed_report}")

    context_block = "\n\n".join(context_parts)

    messages: List[Tuple[str, str]] = [("system", _CHAT_SYSTEM_PROMPT)]
    for item in history[-10:]:
        messages.append((item.role, item.content))
    messages.append(("human", "{user_message}"))

    prompt = ChatPromptTemplate.from_messages(messages)
    return _invoke_with_fallback(
        prompt,
        {
            "context_block": context_block,
            "user_message": message,
        },
        api_key,
    )
