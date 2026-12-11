"""Backend tests for FinPulse FastAPI application."""

import sys
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient

ROOT_DIR = Path(__file__).resolve().parent.parent
BACKEND_DIR = ROOT_DIR / "backend"
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.main import app  # noqa: E402

client = TestClient(app)

VALID_PAYLOAD = {
    "age": 30,
    "years_of_experience": 5,
    "department": "IT",
    "monthly_salary": 90000.0,
    "income_tax": 5000.0,
    "pf_contribution": 5000.0,
    "insurance_deduction": 2000.0,
    "other_deductions": 1500.0,
    "rent_expense": 10000.0,
    "grocery_expense": 10000.0,
    "emi_or_loan_payment": 5000.0,
    "entertainment_expense": 5000.0,
    "other_expenses": 4000.0,
    "savings_amount": 15000.0,
    "investments": 5000.0,
}


def test_health_endpoint():
    res = client.get("/api/health")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "ok"
    assert data["model_loaded"] is True
    assert data["feature_count"] > 0


def test_validate_valid_assessment_calculations():
    res = client.post("/api/assessment/validate", json=VALID_PAYLOAD)
    assert res.status_code == 200
    metrics = res.json()["metrics"]
    assert metrics["total_deductions"] == 13500.0
    assert metrics["net_salary"] == 76500.0
    assert metrics["total_expenditure"] == 34000.0
    assert metrics["disposable_income"] == 42500.0
    assert metrics["total_savings_investments"] == 20000.0
    assert metrics["remaining_money"] == 22500.0
    assert metrics["debt_burden_index"] == round(5000.0 / 90000.0, 3)
    assert metrics["investment_to_savings_ratio"] == round(5000.0 / 15000.0, 3)


def test_validate_rejects_invalid_experience():
    bad = {**VALID_PAYLOAD, "age": 22, "years_of_experience": 10}
    res = client.post("/api/assessment/validate", json=bad)
    assert res.status_code == 422


def test_validate_rejects_deductions_exceeding_salary():
    bad = {**VALID_PAYLOAD, "income_tax": 95000.0}
    res = client.post("/api/assessment/validate", json=bad)
    assert res.status_code == 422


def test_validate_rejects_expenses_exceeding_net_salary():
    bad = {**VALID_PAYLOAD, "rent_expense": 80000.0}
    res = client.post("/api/assessment/validate", json=bad)
    assert res.status_code == 422


def test_validate_rejects_savings_exceeding_disposable():
    bad = {**VALID_PAYLOAD, "savings_amount": 50000.0}
    res = client.post("/api/assessment/validate", json=bad)
    assert res.status_code == 422


def test_predict_endpoint_returns_xgboost_prediction():
    res = client.post("/api/assessment/predict", json=VALID_PAYLOAD)
    assert res.status_code == 200
    body = res.json()
    pred = body["prediction_result"]
    assert isinstance(pred["prediction"], str) and len(pred["prediction"]) > 0
    assert 0.0 <= pred["confidence"] <= 1.0
    assert len(pred["probabilities"]) >= 2
    assert abs(sum(pred["probabilities"].values()) - 1.0) < 1e-3


def test_report_endpoint_parses_six_sections(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "test-key")
    sample_md = """
1. QUICK SNAPSHOT
Based on your numbers, your financial health is predicted to be: Good.

2. WHERE YOUR MONEY GOES
Spending is 44% of take-home pay.

3. WHAT'S WORKING WELL
- Strong savings habit.

4. WHAT NEEDS ATTENTION
- Watch discretionary spend.

5. SIMPLE NEXT STEPS
- Automate monthly transfers.

6. IN SHORT
Good overall position with room to optimize.
"""
    with patch(
        "app.services.financial_service._invoke_with_fallback",
        return_value=sample_md,
    ):
        res = client.post(
            "/api/assessment/report",
            json={"assessment": VALID_PAYLOAD},
        )
    assert res.status_code == 200
    body = res.json()
    assert len(body["sections"]) == 6
    assert body["sections"][0]["title"] == "Quick Snapshot"
    assert body["sections"][5]["title"] == "In Short"


def test_predict_supports_salaries_above_220k():
    high_salary = {**VALID_PAYLOAD, "monthly_salary": 500000.0}
    res = client.post("/api/assessment/predict", json=high_salary)
    assert res.status_code == 200
    body = res.json()
    assert body["metrics"]["net_salary"] == 486500.0
    assert isinstance(body["prediction_result"]["prediction"], str)
