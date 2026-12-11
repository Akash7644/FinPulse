export const DEPARTMENTS = [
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
] as const;

export type Department = (typeof DEPARTMENTS)[number];

export interface AssessmentInput {
  age: number;
  years_of_experience: number;
  department: Department;
  monthly_salary: number;
  income_tax: number;
  pf_contribution: number;
  insurance_deduction: number;
  other_deductions: number;
  rent_expense: number;
  grocery_expense: number;
  emi_or_loan_payment: number;
  entertainment_expense: number;
  other_expenses: number;
  savings_amount: number;
  investments: number;
}

export interface CalculatedMetrics {
  total_deductions: number;
  net_salary: number;
  total_expenditure: number;
  disposable_income: number;
  total_savings_investments: number;
  expense_ratio: number;
  savings_ratio: number;
  investment_ratio: number;
  emi_ratio: number;
  combined_savings_rate: number;
  debt_burden_index: number;
  investment_to_savings_ratio: number;
  remaining_money: number;
}

export interface PredictionResult {
  prediction: string;
  confidence: number;
  probabilities: Record<string, number>;
}

export interface PredictResponse {
  prediction_result: PredictionResult;
  metrics: CalculatedMetrics;
  model_features_payload: Record<string, string | number>;
}

export interface ReportSection {
  id: string;
  number: number;
  title: string;
  content: string;
}

export interface ReportResponse {
  raw_markdown: string;
  sections: ReportSection[];
  prediction_result: PredictionResult;
  metrics: CalculatedMetrics;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
}

export interface SavedAssessmentRecord {
  id: string;
  createdAt: string;
  assessment: AssessmentInput;
  metrics: CalculatedMetrics;
  predictionResult: PredictionResult;
  report?: ReportResponse;
}

export interface HealthStatus {
  status: string;
  service: string;
  version: string;
  model_loaded: boolean;
  feature_count: number;
  ai_configured: boolean;
}
