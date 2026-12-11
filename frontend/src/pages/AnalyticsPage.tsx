import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Scatter,
  Tooltip,
  Treemap,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardHeader } from "@/components/ui/primitives";
import { useAssessment } from "@/contexts/AssessmentContext";
import { useChartTheme } from "@/utils/chartTheme";
import { formatINR, formatPercent } from "@/utils/formatters";

export function AnalyticsPage() {
  const { assessment, metrics } = useAssessment();
  const chartTheme = useChartTheme();

  // 1. Salary Deductions (sorted ascending)
  const deductionData = [
    { name: "Income Tax", value: assessment.income_tax },
    { name: "PF Contribution", value: assessment.pf_contribution },
    { name: "Insurance", value: assessment.insurance_deduction },
    { name: "Other Deductions", value: assessment.other_deductions },
  ].sort((a, b) => a.value - b.value);

  const maxDeduction = Math.max(...deductionData.map((d) => d.value), 1);

  // 2. Monthly Expense Breakdown (sorted ascending)
  const expenseData = [
    { name: "Rent", value: assessment.rent_expense },
    { name: "Groceries", value: assessment.grocery_expense },
    { name: "EMI", value: assessment.emi_or_loan_payment },
    { name: "Entertainment", value: assessment.entertainment_expense },
    { name: "Other", value: assessment.other_expenses },
  ].sort((a, b) => a.value - b.value);

  // 3. Financial Allocation Treemap
  const treemapNodes = [
    { name: "Income Tax", size: assessment.income_tax, fill: "#E8697A" },
    { name: "PF Contribution", size: assessment.pf_contribution, fill: "#D9576A" },
    { name: "Insurance", size: assessment.insurance_deduction, fill: "#C94559" },
    { name: "Other Deductions", size: assessment.other_deductions, fill: "#B23A4C" },
    { name: "Rent", size: assessment.rent_expense, fill: "#0EA5E9" },
    { name: "Groceries", size: assessment.grocery_expense, fill: "#0284C7" },
    { name: "EMI", size: assessment.emi_or_loan_payment, fill: "#0369A1" },
    { name: "Entertainment", size: assessment.entertainment_expense, fill: "#38BDF8" },
    { name: "Other Expenses", size: assessment.other_expenses, fill: "#075985" },
    { name: "Savings", size: assessment.savings_amount, fill: "#10B981" },
    { name: "Investments", size: assessment.investments, fill: "#059669" },
    { name: "Remaining", size: metrics.remaining_money, fill: "#64748B" },
  ].filter((n) => n.size > 0);

  // 4. Financial Ratio Radar Chart
  const radarData = [
    { metric: "Expenses", value: Number((metrics.expense_ratio * 100).toFixed(1)) },
    { metric: "Savings", value: Number((metrics.savings_ratio * 100).toFixed(1)) },
    { metric: "Investments", value: Number((metrics.investment_ratio * 100).toFixed(1)) },
    { metric: "EMI", value: Number((metrics.emi_ratio * 100).toFixed(1)) },
  ];

  const metricTiles = [
    { label: "Gross Salary", value: formatINR(assessment.monthly_salary) },
    { label: "Total Deductions", value: formatINR(metrics.total_deductions) },
    { label: "Net Salary", value: formatINR(metrics.net_salary), accent: true },
    { label: "Total Expenditure", value: formatINR(metrics.total_expenditure) },
    { label: "Disposable Income", value: formatINR(metrics.disposable_income), accent: true },
    { label: "Remaining Money", value: formatINR(metrics.remaining_money) },
    { label: "Savings Ratio", value: formatPercent(metrics.savings_ratio, 2) },
    { label: "Investment Ratio", value: formatPercent(metrics.investment_ratio, 2) },
    { label: "EMI Ratio", value: formatPercent(metrics.emi_ratio, 2) },
    { label: "Debt Burden Index", value: formatPercent(metrics.debt_burden_index, 2) },
    {
      label: "Inv-to-Savings Ratio",
      value: metrics.investment_to_savings_ratio.toFixed(3),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Financial Analytics
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Detailed breakdown of salary deductions, expenses, proportional money allocation, and financial ratios.
        </p>
      </div>

      {/* Complete Metrics Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
        {metricTiles.map((tile) => (
          <Card key={tile.label} className="p-3.5">
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
              {tile.label}
            </p>
            <p
              className={`mt-1.5 font-display text-base font-semibold tabular-nums ${
                tile.accent
                  ? "text-emerald-600 dark:text-mint-400"
                  : "text-slate-900 dark:text-slate-100"
              }`}
            >
              {tile.value}
            </p>
          </Card>
        ))}
      </div>

      {/* Row 1: Salary Deductions + Monthly Expense Breakdown */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Salary Deductions"
            subtitle="Payroll deductions sorted by monthly amount"
          />
          <div className="h-[320px] px-4 pb-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={deductionData}
                layout="vertical"
                margin={{ top: 10, right: 32, left: 16, bottom: 10 }}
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
                  width={118}
                  tick={{ fill: chartTheme.labelColor, fontSize: 12 }}
                />
                <Tooltip
                  contentStyle={chartTheme.tooltipStyle}
                  itemStyle={chartTheme.tooltipItemStyle}
                  formatter={(value: number) => [formatINR(value), "Deduction"]}
                />
                <Bar dataKey="value" radius={[0, 6, 6, 0]} maxBarSize={28}>
                  {deductionData.map((entry) => {
                    const alpha = 0.4 + 0.55 * (entry.value / maxDeduction);
                    return (
                      <Cell
                        key={entry.name}
                        fill={
                          chartTheme.isDark
                            ? `rgba(47, 217, 176, ${alpha.toFixed(2)})`
                            : `rgba(16, 185, 129, ${alpha.toFixed(2)})`
                        }
                      />
                    );
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Monthly Expense Breakdown"
            subtitle="Lollipop view of where monthly spending is concentrated"
          />
          <div className="h-[320px] px-4 pb-4">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={expenseData}
                layout="vertical"
                margin={{ top: 10, right: 32, left: 10, bottom: 10 }}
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
                  width={100}
                  tick={{ fill: chartTheme.labelColor, fontSize: 12 }}
                />
                <Tooltip
                  contentStyle={chartTheme.tooltipStyle}
                  itemStyle={chartTheme.tooltipItemStyle}
                  formatter={(value: number) => [formatINR(value), "Expense"]}
                />
                <Bar
                  dataKey="value"
                  barSize={4}
                  fill={chartTheme.mutedBar}
                  radius={[0, 4, 4, 0]}
                />
                <Scatter dataKey="value" fill="#F59E0B" />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Row 2: Financial Allocation Treemap + Financial Ratio Radar Chart */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader
            title="Monthly Money Allocation (Treemap)"
            subtitle="Proportional breakdown of gross salary across deductions, expenses, savings, and investments"
          />
          <div className="h-[360px] px-4 pb-4">
            {treemapNodes.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-slate-500 dark:text-slate-400">
                No allocation data available.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <Treemap
                  data={treemapNodes}
                  dataKey="size"
                  aspectRatio={4 / 3}
                  stroke={chartTheme.treemapStroke}
                  content={<CustomTreemapCell strokeColor={chartTheme.treemapStroke} />}
                >
                  <Tooltip
                    contentStyle={chartTheme.tooltipStyle}
                    itemStyle={chartTheme.tooltipItemStyle}
                    formatter={(value: number) => [formatINR(value), "Amount"]}
                  />
                </Treemap>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader
            title="Financial Ratio Profile"
            subtitle="Percentage of in-hand salary across key ratios"
          />
          <div className="h-[360px] px-2 pb-4">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="72%" data={radarData}>
                <PolarGrid stroke={chartTheme.gridColor} />
                <PolarAngleAxis
                  dataKey="metric"
                  tick={{ fill: chartTheme.labelColor, fontSize: 12 }}
                />
                <PolarRadiusAxis
                  angle={30}
                  tick={{ fill: chartTheme.axisColor, fontSize: 10 }}
                  tickFormatter={(v) => `${v}%`}
                />
                <Tooltip
                  contentStyle={chartTheme.tooltipStyle}
                  itemStyle={chartTheme.tooltipItemStyle}
                  formatter={(value: number) => [`${value}%`, "Of Net Salary"]}
                />
                <Radar
                  name="Ratio (%)"
                  dataKey="value"
                  stroke="#10B981"
                  fill="#10B981"
                  fillOpacity={0.25}
                />
                <Legend wrapperStyle={{ fontSize: "12px", color: chartTheme.legendColor }} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </div>
  );
}

function CustomTreemapCell(props: {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  name?: string;
  size?: number;
  fill?: string;
  strokeColor?: string;
}) {
  const {
    x = 0,
    y = 0,
    width = 0,
    height = 0,
    name = "",
    size = 0,
    fill = "#1E293B",
    strokeColor = "#070B14",
  } = props;
  if (width < 4 || height < 4) return null;

  const clipId = `treemap-clip-${name.replace(/[^a-zA-Z0-9]/g, "")}-${Math.round(x)}-${Math.round(y)}`;
  const padX = 10;
  const maxChars = Math.max(4, Math.floor((width - padX * 2) / 7));
  const displayName =
    name.length > maxChars ? `${name.slice(0, maxChars - 1)}…` : name;

  const showLabel = width > 56 && height > 34;
  const showValue = width > 64 && height > 52;

  return (
    <g>
      <defs>
        <clipPath id={clipId}>
          <rect x={x + 2} y={y + 2} width={Math.max(0, width - 4)} height={Math.max(0, height - 4)} rx={6} />
        </clipPath>
      </defs>
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        fill={fill}
        stroke={strokeColor}
        strokeWidth={2.5}
        rx={8}
      />
      <g clipPath={`url(#${clipId})`}>
        {showLabel && (
          <text
            x={x + padX}
            y={y + 22}
            fill="#FFFFFF"
            stroke="none"
            fontSize={width < 110 ? 11 : 12.5}
            fontWeight={600}
            fontFamily="Inter, -apple-system, BlinkMacSystemFont, sans-serif"
            textRendering="optimizeLegibility"
          >
            {displayName}
          </text>
        )}
        {showValue && (
          <text
            x={x + padX}
            y={y + 40}
            fill="rgba(255, 255, 255, 0.88)"
            stroke="none"
            fontSize={width < 110 ? 10.5 : 11.5}
            fontWeight={500}
            fontFamily="Inter, -apple-system, BlinkMacSystemFont, sans-serif"
            textRendering="optimizeLegibility"
          >
            {formatINR(size)}
          </text>
        )}
      </g>
    </g>
  );
}
