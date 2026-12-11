import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  Loader2,
  Pencil,
  Sparkles,
} from "lucide-react";
import { Badge, Button, Card } from "@/components/ui/primitives";
import { useAssessment } from "@/contexts/AssessmentContext";
import { useToast } from "@/contexts/ToastContext";
import { api, ApiError } from "@/services/api";
import { DEPARTMENTS, type Department } from "@/types/financial";
import { cn } from "@/utils/cn";
import { formatINR, formatPercent, validateStep } from "@/utils/formatters";

const STEPS = [
  { id: 1, title: "Employee Info" },
  { id: 2, title: "Income & Deductions" },
  { id: 3, title: "Monthly Expenses" },
  { id: 4, title: "Savings & Investments" },
  { id: 5, title: "Review & Assess" },
];

export function AssessmentPage() {
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const navigate = useNavigate();
  const { toast } = useToast();
  const {
    assessment,
    metrics,
    updateAssessment,
    setPredictionResult,
    saveToHistory,
  } = useAssessment();

  const validation = useMemo(() => validateStep(step, assessment), [step, assessment]);
  const fullValidation = useMemo(() => validateStep(5, assessment), [assessment]);

  const handleNumberChange = (
    field: keyof typeof assessment,
    raw: string,
    isInt = false
  ) => {
    const parsed = isInt ? parseInt(raw, 10) : parseFloat(raw);
    updateAssessment({ [field]: Number.isNaN(parsed) ? 0 : parsed });
    setServerError(null);
  };

  const handleNext = () => {
    if (!validation.valid) return;
    setStep((s) => Math.min(5, s + 1));
  };

  const handlePrev = () => {
    setStep((s) => Math.max(1, s - 1));
  };

  const handleAssess = async () => {
    if (!fullValidation.valid || submitting) return;
    setSubmitting(true);
    setServerError(null);
    try {
      const response = await api.predictAssessment(assessment);
      setPredictionResult(response.prediction_result);
      saveToHistory(response.prediction_result);
      toast({
        title: "Assessment Complete",
        description: `Predicted Financial Health: ${response.prediction_result.prediction}`,
        variant: "success",
      });
      navigate("/report");
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : "Unable to connect to the assessment server. Please ensure the FastAPI backend is running.";
      setServerError(msg);
      toast({ title: "Assessment Failed", description: msg, variant: "error" });
    } finally {
      setSubmitting(false);
    }
  };

  const errorMessages = Object.values(validation.errors);

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Financial Health Assessment
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Complete the 5-step profile to calculate your financial metrics and run the financial health model.
        </p>
      </div>

      {/* Stepper */}
      <div className="grid grid-cols-5 gap-2">
        {STEPS.map((s) => {
          const isCurrent = s.id === step;
          const isCompleted = s.id < step;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                if (s.id < step || validation.valid) setStep(s.id);
              }}
              className={cn(
                "flex flex-col items-start gap-1 rounded-xl border p-2.5 text-left transition-all",
                isCurrent &&
                  "border-emerald-500/60 bg-emerald-50/80 dark:border-mint-400/60 dark:bg-mint-400/10",
                isCompleted &&
                  "border-slate-200 bg-white hover:border-emerald-500/40 dark:border-navy-600 dark:bg-navy-850 dark:hover:border-mint-400/40",
                !isCurrent &&
                  !isCompleted &&
                  "border-slate-200/70 bg-slate-50/70 opacity-70 dark:border-navy-800 dark:bg-navy-900/60"
              )}
            >
              <div className="flex items-center gap-1.5">
                <span
                  className={cn(
                    "flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold shrink-0",
                    isCurrent &&
                      "bg-emerald-600 text-white dark:bg-mint-400 dark:text-navy-950",
                    isCompleted &&
                      "bg-emerald-100 text-emerald-700 dark:bg-mint-400/20 dark:text-mint-400",
                    !isCurrent &&
                      !isCompleted &&
                      "bg-slate-200 text-slate-600 dark:bg-navy-800 dark:text-slate-400"
                  )}
                >
                  {isCompleted ? <Check className="h-3 w-3" /> : s.id}
                </span>
                <span className="hidden sm:inline text-xs font-medium text-slate-800 dark:text-slate-200 truncate">
                  {s.title}
                </span>
              </div>
              <span className="sm:hidden text-[10px] font-medium text-slate-600 dark:text-slate-300 truncate w-full">
                {s.title}
              </span>
            </button>
          );
        })}
      </div>

      {/* Form Card */}
      <Card className="p-6 space-y-6">
        {step === 1 && (
          <div className="space-y-5">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                Step 1 — Employee Information
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Basic demographic and role details used by the prediction model.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <NumberField
                label="Age (22 – 60)"
                value={assessment.age}
                min={22}
                max={60}
                step={1}
                error={validation.errors.age}
                onChange={(v) => handleNumberChange("age", v, true)}
              />
              <NumberField
                label="Years of Experience (0 – 38)"
                value={assessment.years_of_experience}
                min={0}
                max={38}
                step={1}
                error={validation.errors.years_of_experience}
                onChange={(v) => handleNumberChange("years_of_experience", v, true)}
              />
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Department
                </label>
                <select
                  value={assessment.department}
                  onChange={(e) =>
                    updateAssessment({ department: e.target.value as Department })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 dark:border-navy-600 dark:bg-navy-900 dark:text-slate-100 dark:focus:border-mint-400 dark:focus:ring-mint-400"
                >
                  {DEPARTMENTS.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                Step 2 — Income & Deductions
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Enter gross monthly salary (₹35,000 – ₹2,20,000) and payroll deductions.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <NumberField
                label="Monthly Salary (₹)"
                value={assessment.monthly_salary}
                min={35000}
                max={220000}
                step={1000}
                error={validation.errors.monthly_salary}
                onChange={(v) => handleNumberChange("monthly_salary", v)}
              />
              <NumberField
                label="Income Tax (₹)"
                value={assessment.income_tax}
                min={0}
                step={500}
                error={validation.errors.income_tax}
                onChange={(v) => handleNumberChange("income_tax", v)}
              />
              <NumberField
                label="PF Contribution (₹)"
                value={assessment.pf_contribution}
                min={0}
                step={500}
                error={validation.errors.pf_contribution}
                onChange={(v) => handleNumberChange("pf_contribution", v)}
              />
              <NumberField
                label="Insurance Deduction (₹)"
                value={assessment.insurance_deduction}
                min={0}
                step={500}
                error={validation.errors.insurance_deduction}
                onChange={(v) => handleNumberChange("insurance_deduction", v)}
              />
              <NumberField
                label="Other Deductions (₹)"
                value={assessment.other_deductions}
                min={0}
                step={500}
                error={validation.errors.other_deductions}
                onChange={(v) => handleNumberChange("other_deductions", v)}
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 pt-2">
              <SummaryPill label="In-Hand Salary" value={formatINR(metrics.net_salary)} highlight />
              <SummaryPill label="Total Deductions" value={formatINR(metrics.total_deductions)} />
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                Step 3 — Monthly Expenses
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Total monthly expenses cannot exceed your in-hand salary ({formatINR(metrics.net_salary)}).
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <NumberField
                label="Rent Expense (₹)"
                value={assessment.rent_expense}
                min={0}
                step={500}
                error={validation.errors.rent_expense}
                onChange={(v) => handleNumberChange("rent_expense", v)}
              />
              <NumberField
                label="Grocery Expense (₹)"
                value={assessment.grocery_expense}
                min={0}
                step={500}
                error={validation.errors.grocery_expense}
                onChange={(v) => handleNumberChange("grocery_expense", v)}
              />
              <NumberField
                label="EMI / Loan Payment (₹)"
                value={assessment.emi_or_loan_payment}
                min={0}
                step={500}
                error={validation.errors.emi_or_loan_payment}
                onChange={(v) => handleNumberChange("emi_or_loan_payment", v)}
              />
              <NumberField
                label="Entertainment Expense (₹)"
                value={assessment.entertainment_expense}
                min={0}
                step={500}
                error={validation.errors.entertainment_expense}
                onChange={(v) => handleNumberChange("entertainment_expense", v)}
              />
              <NumberField
                label="Other Expenses (₹)"
                value={assessment.other_expenses}
                min={0}
                step={500}
                error={validation.errors.other_expenses}
                onChange={(v) => handleNumberChange("other_expenses", v)}
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 pt-2">
              <SummaryPill
                label="Total Monthly Expenses"
                value={formatINR(metrics.total_expenditure)}
              />
              <SummaryPill
                label="Money Left After Expenses"
                value={formatINR(metrics.disposable_income)}
                highlight
              />
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-5">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                Step 4 — Savings & Investments
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Combined savings and investments cannot exceed your disposable income (
                {formatINR(metrics.disposable_income)}).
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <NumberField
                label="Savings Amount (₹)"
                value={assessment.savings_amount}
                min={0}
                step={500}
                error={validation.errors.savings_amount}
                onChange={(v) => handleNumberChange("savings_amount", v)}
              />
              <NumberField
                label="Investments (₹)"
                value={assessment.investments}
                min={0}
                step={500}
                error={validation.errors.investments}
                onChange={(v) => handleNumberChange("investments", v)}
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 pt-2">
              <SummaryPill
                label="Savings + Investments"
                value={formatINR(metrics.total_savings_investments)}
                highlight
              />
              <SummaryPill
                label="Combined Rate"
                value={formatPercent(metrics.combined_savings_rate)}
              />
              <SummaryPill label="Unallocated Money" value={formatINR(metrics.remaining_money)} />
            </div>
          </div>
        )}

        {step === 5 && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                  Step 5 — Review & Assess
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Verify all figures before running the financial health model.
                </p>
              </div>
              <Badge tone={fullValidation.valid ? "mint" : "rose"}>
                {fullValidation.valid ? "Ready to Assess" : "Fix Validation Errors"}
              </Badge>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <ReviewBlock title="Employee Info" onEdit={() => setStep(1)}>
                <ReviewRow label="Age" value={`${assessment.age} years`} />
                <ReviewRow label="Experience" value={`${assessment.years_of_experience} years`} />
                <ReviewRow label="Department" value={assessment.department} />
              </ReviewBlock>

              <ReviewBlock title="Income & Deductions" onEdit={() => setStep(2)}>
                <ReviewRow label="Monthly Salary" value={formatINR(assessment.monthly_salary)} />
                <ReviewRow label="Total Deductions" value={formatINR(metrics.total_deductions)} />
                <ReviewRow label="In-Hand Salary" value={formatINR(metrics.net_salary)} accent />
              </ReviewBlock>

              <ReviewBlock title="Monthly Expenses" onEdit={() => setStep(3)}>
                <ReviewRow label="Rent" value={formatINR(assessment.rent_expense)} />
                <ReviewRow label="Groceries" value={formatINR(assessment.grocery_expense)} />
                <ReviewRow label="EMI / Loan" value={formatINR(assessment.emi_or_loan_payment)} />
                <ReviewRow
                  label="Entertainment"
                  value={formatINR(assessment.entertainment_expense)}
                />
                <ReviewRow label="Other Expenses" value={formatINR(assessment.other_expenses)} />
                <ReviewRow
                  label="Total Expenses"
                  value={formatINR(metrics.total_expenditure)}
                  accent
                />
              </ReviewBlock>

              <ReviewBlock title="Savings & Key Ratios" onEdit={() => setStep(4)}>
                <ReviewRow
                  label="Disposable Income"
                  value={formatINR(metrics.disposable_income)}
                />
                <ReviewRow label="Savings Amount" value={formatINR(assessment.savings_amount)} />
                <ReviewRow label="Investments" value={formatINR(assessment.investments)} />
                <ReviewRow label="Unallocated" value={formatINR(metrics.remaining_money)} />
                <ReviewRow
                  label="Debt Burden Index"
                  value={formatPercent(metrics.debt_burden_index)}
                />
                <ReviewRow
                  label="Inv-to-Savings Ratio"
                  value={metrics.investment_to_savings_ratio.toFixed(2)}
                />
              </ReviewBlock>
            </div>
          </div>
        )}

        {/* Validation Errors */}
        {errorMessages.length > 0 && (
          <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-700 dark:border-rose-500/40 dark:bg-rose-500/10 dark:text-rose-300">
            <AlertCircle className="h-4 w-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              {errorMessages.map((msg) => (
                <p key={msg}>{msg}</p>
              ))}
            </div>
          </div>
        )}

        {serverError && (
          <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-700 dark:border-rose-500/40 dark:bg-rose-500/10 dark:text-rose-300">
            <AlertCircle className="h-4 w-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
            <p>{serverError}</p>
          </div>
        )}

        {/* Navigation Footer */}
        <div className="flex items-center justify-between border-t border-slate-200/80 dark:border-navy-700/80 pt-4">
          <Button
            type="button"
            variant="secondary"
            onClick={handlePrev}
            disabled={step === 1 || submitting}
          >
            <ArrowLeft className="h-4 w-4" />
            Previous
          </Button>

          {step < 5 ? (
            <Button type="button" onClick={handleNext} disabled={!validation.valid}>
              Next Step
              <ArrowRight className="h-4 w-4" />
            </Button>
          ) : (
            <Button
              type="button"
              size="lg"
              onClick={handleAssess}
              disabled={!fullValidation.valid || submitting}
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Running Health Model...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Assess Financial Health
                </>
              )}
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
}

function NumberField({
  label,
  value,
  min,
  max,
  step = 1,
  error,
  onChange,
}: {
  label: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  error?: string;
  onChange: (val: string) => void;
}) {
  return (
    <div>
      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
        {label}
      </label>
      <input
        type="number"
        value={value}
        min={min}
        max={max}
        step={step}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          "w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 tabular-nums focus:outline-none focus:ring-1 dark:bg-navy-900 dark:text-slate-100 transition-colors",
          error
            ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500 dark:border-rose-500/60 dark:focus:border-rose-400 dark:focus:ring-rose-400"
            : "border-slate-200 focus:border-emerald-500 focus:ring-emerald-500 dark:border-navy-600 dark:focus:border-mint-400 dark:focus:ring-mint-400"
        )}
      />
      {error && <p className="mt-1 text-[11px] text-rose-600 dark:text-rose-400">{error}</p>}
    </div>
  );
}

function SummaryPill({
  label,
  value,
  highlight = false,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div className="rounded-xl border border-slate-200/90 bg-slate-50/80 dark:border-navy-700/80 dark:bg-navy-900/80 px-4 py-3 flex items-center justify-between">
      <span className="text-xs text-slate-500 dark:text-slate-400">{label}</span>
      <span
        className={cn(
          "font-display text-base font-semibold tabular-nums",
          highlight
            ? "text-emerald-600 dark:text-mint-400"
            : "text-slate-900 dark:text-slate-100"
        )}
      >
        {value}
      </span>
    </div>
  );
}

function ReviewBlock({
  title,
  onEdit,
  children,
}: {
  title: string;
  onEdit: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-slate-200/90 bg-slate-50/60 dark:border-navy-700/80 dark:bg-navy-900/60 p-4 space-y-2.5">
      <div className="flex items-center justify-between border-b border-slate-200/80 dark:border-navy-700/60 pb-2">
        <h3 className="font-display text-sm font-semibold text-slate-800 dark:text-slate-200">
          {title}
        </h3>
        <button
          type="button"
          onClick={onEdit}
          className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-mint-400 hover:underline"
        >
          <Pencil className="h-3 w-3" />
          Edit
        </button>
      </div>
      <div className="space-y-1.5">{children}</div>
    </div>
  );
}

function ReviewRow({
  label,
  value,
  accent = false,
}: {
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <div className="flex items-center justify-between text-xs">
      <span className="text-slate-500 dark:text-slate-400">{label}</span>
      <span
        className={cn(
          "font-medium tabular-nums",
          accent
            ? "text-emerald-600 dark:text-mint-400 font-semibold"
            : "text-slate-800 dark:text-slate-200"
        )}
      >
        {value}
      </span>
    </div>
  );
}
