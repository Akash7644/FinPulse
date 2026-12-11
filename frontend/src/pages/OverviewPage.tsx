import React from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  BarChart3,
  Bot,
  CreditCard,
  FileText,
  History,
  PiggyBank,
  ShieldCheck,
  TrendingUp,
  Wallet,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Badge, Button, Card, CardHeader } from "@/components/ui/primitives";
import { useAssessment } from "@/contexts/AssessmentContext";
import { useChartTheme } from "@/utils/chartTheme";
import { formatINR, formatPercent } from "@/utils/formatters";

export function OverviewPage() {
  const navigate = useNavigate();
  const { assessment, metrics, predictionResult, history } = useAssessment();
  const chartTheme = useChartTheme();

  const incomeBreakdownData = [
    { name: "In-Hand Salary", value: Math.max(metrics.net_salary, 0), fill: "#10B981" },
    { name: "Income Tax", value: assessment.income_tax, fill: "#E8697A" },
    { name: "PF Contribution", value: assessment.pf_contribution, fill: "#D9576A" },
    { name: "Insurance", value: assessment.insurance_deduction, fill: "#E8B44C" },
    { name: "Other Deductions", value: assessment.other_deductions, fill: "#64748B" },
  ];

  const expenseDistributionData = [
    { name: "Rent", value: assessment.rent_expense, fill: "#0EA5E9" },
    { name: "Groceries", value: assessment.grocery_expense, fill: "#10B981" },
    { name: "EMI / Loan", value: assessment.emi_or_loan_payment, fill: "#F59E0B" },
    { name: "Entertainment", value: assessment.entertainment_expense, fill: "#6366F1" },
    { name: "Other", value: assessment.other_expenses, fill: "#64748B" },
  ].filter((d) => d.value > 0);

  const savingsVsInvestmentsData = [
    { name: "Savings", value: assessment.savings_amount, fill: "#10B981" },
    { name: "Investments", value: assessment.investments, fill: "#F59E0B" },
    {
      name: "Unallocated",
      value: metrics.remaining_money,
      fill: chartTheme.mutedBar,
    },
  ];

  const allocationSummaryData = [
    { name: "Deductions", amount: metrics.total_deductions, fill: "#E8697A" },
    { name: "Expenses", amount: metrics.total_expenditure, fill: "#0EA5E9" },
    { name: "Savings", amount: assessment.savings_amount, fill: "#10B981" },
    { name: "Investments", amount: assessment.investments, fill: "#F59E0B" },
    { name: "Remaining", amount: metrics.remaining_money, fill: "#64748B" },
  ];

  const latestHistory = history[0];

  return (
    <div className="space-y-6">
      {/* Header & Hero CTA */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-mint-400 mb-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-500 dark:bg-mint-400" />
            Employee Financial Intelligence
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Financial Health Overview
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Real-time snapshot of your salary allocation, expenses, savings, and ML-backed financial health.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Button size="lg" onClick={() => navigate("/assessment")}>
            Start New Assessment
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Financial Health Status Banner */}
      <Card className="p-5 sm:p-6 bg-gradient-to-r from-white via-white to-emerald-50/70 dark:from-navy-850 dark:via-navy-850 dark:to-mint-400/5">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <ShieldCheck className="h-5 w-5 text-emerald-600 dark:text-mint-400" />
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Financial Health Status
              </span>
              {predictionResult ? (
                <Badge tone="mint">{predictionResult.prediction}</Badge>
              ) : (
                <Badge tone="gold">Pending Assessment</Badge>
              )}
            </div>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              {predictionResult
                ? `Predicted Financial Health: ${predictionResult.prediction} (${(
                    predictionResult.confidence * 100
                  ).toFixed(1)}% model confidence)`
                : "Complete a financial assessment to generate your ML prediction and AI report."}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Active profile: {assessment.department} • Age {assessment.age} •{" "}
              {assessment.years_of_experience} yrs experience
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {predictionResult ? (
              <>
                <Button variant="secondary" size="sm" onClick={() => navigate("/report")}>
                  <FileText className="h-4 w-4" />
                  View AI Report
                </Button>
                <Button variant="secondary" size="sm" onClick={() => navigate("/assistant")}>
                  <Bot className="h-4 w-4" />
                  Ask AI Assistant
                </Button>
              </>
            ) : (
              <Button variant="secondary" size="sm" onClick={() => navigate("/assessment")}>
                Run Assessment Now
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* Salary Cashflow Strip */}
      <Card className="p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Gross Salary Cashflow Breakdown ({formatINR(assessment.monthly_salary)})
          </span>
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-rose-500" /> Deductions
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-sky-500" /> Expenses
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-500 dark:bg-mint-400" /> Savings &
              Investments
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-slate-400 dark:bg-slate-600" /> Unallocated
            </span>
          </div>
        </div>
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-navy-800 flex">
          {assessment.monthly_salary > 0 && (
            <>
              <div
                className="bg-rose-500 transition-all duration-300"
                style={{
                  width: `${(metrics.total_deductions / assessment.monthly_salary) * 100}%`,
                }}
                title={`Deductions: ${formatINR(metrics.total_deductions)}`}
              />
              <div
                className="bg-sky-500 transition-all duration-300"
                style={{
                  width: `${(metrics.total_expenditure / assessment.monthly_salary) * 100}%`,
                }}
                title={`Expenses: ${formatINR(metrics.total_expenditure)}`}
              />
              <div
                className="bg-emerald-500 dark:bg-mint-400 transition-all duration-300"
                style={{
                  width: `${(metrics.total_savings_investments / assessment.monthly_salary) * 100}%`,
                }}
                title={`Savings & Investments: ${formatINR(metrics.total_savings_investments)}`}
              />
              <div
                className="bg-slate-400 dark:bg-slate-600 transition-all duration-300"
                style={{
                  width: `${(metrics.remaining_money / assessment.monthly_salary) * 100}%`,
                }}
                title={`Unallocated: ${formatINR(metrics.remaining_money)}`}
              />
            </>
          )}
        </div>
      </Card>

      {/* Primary KPI Grid (8 metrics) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Gross Monthly Salary"
          value={formatINR(assessment.monthly_salary)}
          sub={`${formatINR(metrics.total_deductions)} total deductions`}
          icon={<Wallet className="h-4 w-4 text-emerald-600 dark:text-mint-400" />}
        />
        <KpiCard
          label="In-Hand Salary"
          value={formatINR(metrics.net_salary)}
          sub="Net take-home pay"
          icon={<Wallet className="h-4 w-4 text-emerald-600 dark:text-mint-400" />}
        />
        <KpiCard
          label="Total Monthly Expenses"
          value={formatINR(metrics.total_expenditure)}
          sub={`${formatPercent(metrics.expense_ratio)} of in-hand pay`}
          icon={<CreditCard className="h-4 w-4 text-amber-600 dark:text-gold-400" />}
        />
        <KpiCard
          label="Monthly Disposable Income"
          value={formatINR(metrics.disposable_income)}
          sub="Money left after expenses"
          icon={<TrendingUp className="h-4 w-4 text-emerald-600 dark:text-mint-400" />}
        />
        <KpiCard
          label="Savings Amount"
          value={formatINR(assessment.savings_amount)}
          sub={`${formatPercent(metrics.savings_ratio)} savings ratio`}
          icon={<PiggyBank className="h-4 w-4 text-emerald-600 dark:text-mint-400" />}
        />
        <KpiCard
          label="Investment Amount"
          value={formatINR(assessment.investments)}
          sub={`${formatPercent(metrics.investment_ratio)} investment ratio`}
          icon={<TrendingUp className="h-4 w-4 text-amber-600 dark:text-gold-400" />}
        />
        <KpiCard
          label="Savings & Investment Rate"
          value={formatPercent(metrics.combined_savings_rate)}
          sub={`${formatINR(metrics.total_savings_investments)} / month`}
          icon={<PiggyBank className="h-4 w-4 text-emerald-600 dark:text-mint-400" />}
        />
        <KpiCard
          label="EMI Burden"
          value={formatPercent(metrics.debt_burden_index)}
          sub={`${formatINR(assessment.emi_or_loan_payment)} EMI / month`}
          icon={<CreditCard className="h-4 w-4 text-rose-600 dark:text-rose-400" />}
        />
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Income & Deduction Breakdown */}
        <Card>
          <CardHeader
            title="Income & Deduction Breakdown"
            subtitle="How gross salary splits into take-home pay and deductions"
          />
          <div className="h-[270px] px-4 pb-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={incomeBreakdownData}
                layout="vertical"
                margin={{ top: 5, right: 24, left: 20, bottom: 5 }}
              >
                <CartesianGrid
                  stroke={chartTheme.gridColor}
                  strokeDasharray="3 3"
                  horizontal={false}
                />
                <XAxis
                  type="number"
                  tick={{ fill: chartTheme.axisColor, fontSize: 11 }}
                  tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={110}
                  tick={{ fill: chartTheme.labelColor, fontSize: 11 }}
                />
                <Tooltip
                  contentStyle={chartTheme.tooltipStyle}
                  itemStyle={chartTheme.tooltipItemStyle}
                  formatter={(value: number) => [formatINR(value), "Amount"]}
                />
                <Bar dataKey="value" radius={[0, 6, 6, 0]}>
                  {incomeBreakdownData.map((entry) => (
                    <Cell key={entry.name} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Monthly Expense Distribution */}
        <Card>
          <CardHeader
            title="Monthly Expense Distribution"
            subtitle="Share of monthly spending by category"
          />
          <div className="h-[270px] px-4 pb-4">
            {expenseDistributionData.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-slate-500 dark:text-slate-400">
                No monthly expenses recorded.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={expenseDistributionData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={58}
                    outerRadius={92}
                    paddingAngle={3}
                  >
                    {expenseDistributionData.map((entry) => (
                      <Cell key={entry.name} fill={entry.fill} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={chartTheme.tooltipStyle}
                    itemStyle={chartTheme.tooltipItemStyle}
                    formatter={(value: number) => [formatINR(value), "Expense"]}
                  />
                  <Legend wrapperStyle={{ fontSize: "11px", color: chartTheme.legendColor }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        {/* Savings vs Investments */}
        <Card>
          <CardHeader
            title="Savings vs Investments"
            subtitle="Allocation of disposable income after expenses"
          />
          <div className="h-[260px] px-4 pb-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={savingsVsInvestmentsData}
                margin={{ top: 10, right: 20, left: 10, bottom: 5 }}
              >
                <CartesianGrid
                  stroke={chartTheme.gridColor}
                  strokeDasharray="3 3"
                  vertical={false}
                />
                <XAxis
                  dataKey="name"
                  tick={{ fill: chartTheme.labelColor, fontSize: 12 }}
                />
                <YAxis
                  tick={{ fill: chartTheme.axisColor, fontSize: 11 }}
                  tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`}
                />
                <Tooltip
                  contentStyle={chartTheme.tooltipStyle}
                  itemStyle={chartTheme.tooltipItemStyle}
                  formatter={(value: number) => [formatINR(value), "Amount"]}
                />
                <Bar dataKey="value" radius={[6, 6, 0, 0]} maxBarSize={64}>
                  {savingsVsInvestmentsData.map((entry) => (
                    <Cell key={entry.name} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Financial Allocation Summary */}
        <Card>
          <CardHeader
            title="Overall Financial Allocation"
            subtitle="Complete monthly cashflow from gross salary"
          />
          <div className="h-[260px] px-4 pb-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={allocationSummaryData}
                margin={{ top: 10, right: 20, left: 10, bottom: 5 }}
              >
                <CartesianGrid
                  stroke={chartTheme.gridColor}
                  strokeDasharray="3 3"
                  vertical={false}
                />
                <XAxis
                  dataKey="name"
                  tick={{ fill: chartTheme.labelColor, fontSize: 11 }}
                />
                <YAxis
                  tick={{ fill: chartTheme.axisColor, fontSize: 11 }}
                  tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`}
                />
                <Tooltip
                  contentStyle={chartTheme.tooltipStyle}
                  itemStyle={chartTheme.tooltipItemStyle}
                  formatter={(value: number) => [formatINR(value), "Amount"]}
                />
                <Bar dataKey="amount" radius={[6, 6, 0, 0]} maxBarSize={56}>
                  {allocationSummaryData.map((entry) => (
                    <Cell key={entry.name} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Quick Actions & Recent Assessment */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2 flex flex-col justify-between gap-4">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Quick Workspace Actions
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Jump directly to detailed analytics, AI report generation, or saved history.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <button
              onClick={() => navigate("/analytics")}
              className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-left hover:border-emerald-500/50 dark:border-navy-700 dark:bg-navy-900/70 dark:hover:border-mint-400/50 transition-colors"
            >
              <div className="flex items-center gap-2.5">
                <BarChart3 className="h-4 w-4 text-emerald-600 dark:text-mint-400" />
                <span className="text-xs font-medium text-slate-800 dark:text-slate-200">
                  Deep Analytics
                </span>
              </div>
              <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
            </button>
            <button
              onClick={() => navigate("/report")}
              className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-left hover:border-emerald-500/50 dark:border-navy-700 dark:bg-navy-900/70 dark:hover:border-mint-400/50 transition-colors"
            >
              <div className="flex items-center gap-2.5">
                <FileText className="h-4 w-4 text-emerald-600 dark:text-mint-400" />
                <span className="text-xs font-medium text-slate-800 dark:text-slate-200">
                  AI Report
                </span>
              </div>
              <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
            </button>
            <button
              onClick={() => navigate("/history")}
              className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-left hover:border-emerald-500/50 dark:border-navy-700 dark:bg-navy-900/70 dark:hover:border-mint-400/50 transition-colors"
            >
              <div className="flex items-center gap-2.5">
                <History className="h-4 w-4 text-emerald-600 dark:text-mint-400" />
                <span className="text-xs font-medium text-slate-800 dark:text-slate-200">
                  Saved History ({history.length})
                </span>
              </div>
              <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
            </button>
          </div>
        </Card>

        <Card className="p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Latest Saved Run
            </h3>
            {latestHistory && (
              <Badge tone="mint">{latestHistory.predictionResult.prediction}</Badge>
            )}
          </div>
          {latestHistory ? (
            <div className="space-y-1.5 text-xs">
              <p className="text-slate-700 dark:text-slate-200 font-medium">
                {latestHistory.assessment.department} •{" "}
                {formatINR(latestHistory.assessment.monthly_salary)} gross
              </p>
              <p className="text-slate-500 dark:text-slate-400">
                {new Date(latestHistory.createdAt).toLocaleString()}
              </p>
              <button
                onClick={() => navigate("/history")}
                className="inline-flex items-center gap-1 text-emerald-600 dark:text-mint-400 font-medium hover:underline pt-1"
              >
                View all assessments <ArrowRight className="h-3 w-3" />
              </button>
            </div>
          ) : (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              No saved runs yet. Submit an assessment to record your baseline.
            </p>
          )}
        </Card>
      </div>
    </div>
  );
}

function KpiCard({
  label,
  value,
  sub,
  icon,
}: {
  label: string;
  value: string;
  sub: string;
  icon: React.ReactNode;
}) {
  return (
    <Card className="p-4 sm:p-5 hover:border-slate-300 dark:hover:border-navy-600 transition-all">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
          {label}
        </span>
        <div className="rounded-lg bg-slate-100 dark:bg-navy-800 p-1.5">{icon}</div>
      </div>
      <p className="mt-2.5 font-display text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
        {value}
      </p>
      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 truncate">{sub}</p>
    </Card>
  );
}
