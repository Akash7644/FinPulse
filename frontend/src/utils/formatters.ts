import type { AssessmentInput, CalculatedMetrics } from "@/types/financial";

export const DEFAULT_ASSESSMENT: AssessmentInput = {
  age: 30,
  years_of_experience: 5,
  department: "IT",
  monthly_salary: 90000,
  income_tax: 5000,
  pf_contribution: 5000,
  insurance_deduction: 2000,
  other_deductions: 1500,
  rent_expense: 10000,
  grocery_expense: 10000,
  emi_or_loan_payment: 5000,
  entertainment_expense: 5000,
  other_expenses: 4000,
  savings_amount: 15000,
  investments: 5000,
};

export function formatINR(value: number, decimals = 0): string {
  const safe = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(safe);
}

export function formatPercent(ratio: number, decimals = 1): string {
  const safe = Number.isFinite(ratio) ? ratio : 0;
  return `${(safe * 100).toFixed(decimals)}%`;
}

/**
 * Exact mirror of app.py financial calculations for instant UI responsiveness.
 * Authoritative validation and ML prediction always run on the FastAPI backend.
 */
export function computeMetrics(data: AssessmentInput): CalculatedMetrics {
  const total_deductions =
    data.income_tax +
    data.pf_contribution +
    data.insurance_deduction +
    data.other_deductions;

  const net_salary = data.monthly_salary - total_deductions;

  const total_expenditure =
    data.rent_expense +
    data.grocery_expense +
    data.emi_or_loan_payment +
    data.entertainment_expense +
    data.other_expenses;

  const disposable_income = net_salary - total_expenditure;
  const total_savings_investments = data.savings_amount + data.investments;

  const expense_ratio = net_salary > 0 ? total_expenditure / net_salary : 0;
  const savings_ratio = net_salary > 0 ? data.savings_amount / net_salary : 0;
  const investment_ratio = net_salary > 0 ? data.investments / net_salary : 0;
  const emi_ratio = net_salary > 0 ? data.emi_or_loan_payment / net_salary : 0;

  const debt_burden_index =
    data.monthly_salary > 0
      ? Math.round((data.emi_or_loan_payment / data.monthly_salary) * 1000) / 1000
      : 0;

  const investment_to_savings_ratio =
    data.savings_amount > 0
      ? Math.round((data.investments / data.savings_amount) * 1000) / 1000
      : 0;

  const remaining_money = Math.max(
    disposable_income - data.savings_amount - data.investments,
    0
  );
  const combined_savings_rate = savings_ratio + investment_ratio;

  return {
    total_deductions,
    net_salary,
    total_expenditure,
    disposable_income,
    total_savings_investments,
    expense_ratio,
    savings_ratio,
    investment_ratio,
    emi_ratio,
    combined_savings_rate,
    debt_burden_index,
    investment_to_savings_ratio,
    remaining_money,
  };
}

export interface StepValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

export function validateStep(step: number, data: AssessmentInput): StepValidationResult {
  const errors: Record<string, string> = {};
  const metrics = computeMetrics(data);

  if (step === 1 || step === 5) {
    if (data.age < 22 || data.age > 60 || !Number.isInteger(data.age)) {
      errors.age = "Age must be a whole number between 22 and 60.";
    }
    if (
      data.years_of_experience < 0 ||
      data.years_of_experience > 38 ||
      !Number.isInteger(data.years_of_experience)
    ) {
      errors.years_of_experience = "Experience must be a whole number between 0 and 38.";
    }
    if (data.years_of_experience > data.age - 18) {
      errors.years_of_experience =
        "Please enter a valid combination of age and years of experience.";
    }
  }

  if (step === 2 || step === 5) {
    if (data.monthly_salary < 35000 || data.monthly_salary > 220000) {
      errors.monthly_salary = "Monthly salary must be between ₹35,000 and ₹2,20,000.";
    }
    if (data.income_tax < 0) errors.income_tax = "Cannot be negative.";
    if (data.pf_contribution < 0) errors.pf_contribution = "Cannot be negative.";
    if (data.insurance_deduction < 0) errors.insurance_deduction = "Cannot be negative.";
    if (data.other_deductions < 0) errors.other_deductions = "Cannot be negative.";
    if (metrics.total_deductions > data.monthly_salary) {
      errors.total_deductions =
        "Total deductions cannot be greater than your monthly salary.";
    }
  }

  if (step === 3 || step === 5) {
    if (data.rent_expense < 0) errors.rent_expense = "Cannot be negative.";
    if (data.grocery_expense < 0) errors.grocery_expense = "Cannot be negative.";
    if (data.emi_or_loan_payment < 0) errors.emi_or_loan_payment = "Cannot be negative.";
    if (data.entertainment_expense < 0) errors.entertainment_expense = "Cannot be negative.";
    if (data.other_expenses < 0) errors.other_expenses = "Cannot be negative.";
    if (metrics.total_expenditure > metrics.net_salary) {
      errors.total_expenditure =
        "Your total monthly expenses cannot be greater than your in-hand salary.";
    }
  }

  if (step === 4 || step === 5) {
    if (data.savings_amount < 0) errors.savings_amount = "Cannot be negative.";
    if (data.investments < 0) errors.investments = "Cannot be negative.";
    if (metrics.total_savings_investments > metrics.disposable_income) {
      errors.total_savings_investments =
        "Savings and investments cannot be greater than the money left after your monthly expenses.";
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}
