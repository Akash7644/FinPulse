import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { jsPDF } from "jspdf";
import {
  AlertTriangle,
  Bot,
  Download,
  FileText,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Badge, Button, Card, CardHeader, Skeleton } from "@/components/ui/primitives";
import { useAssessment } from "@/contexts/AssessmentContext";
import { useToast } from "@/contexts/ToastContext";
import { api, ApiError } from "@/services/api";
import { useChartTheme } from "@/utils/chartTheme";
import { formatINR } from "@/utils/formatters";

export function ReportPage() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const chartTheme = useChartTheme();
  const {
    assessment,
    metrics,
    predictionResult,
    report,
    setPredictionResult,
    setReport,
    saveToHistory,
  } = useAssessment();

  const [predicting, setPredicting] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleRunPrediction = async () => {
    setPredicting(true);
    setError(null);
    try {
      const res = await api.predictAssessment(assessment);
      setPredictionResult(res.prediction_result);
      saveToHistory(res.prediction_result);
      toast({
        title: "Prediction Ready",
        description: `Financial Health: ${res.prediction_result.prediction}`,
        variant: "success",
      });
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : "Unable to run prediction. Check that the FastAPI backend is running.";
      setError(msg);
      toast({ title: "Prediction Failed", description: msg, variant: "error" });
    } finally {
      setPredicting(false);
    }
  };

  const handleGenerateReport = async () => {
    setGenerating(true);
    setError(null);
    try {
      const res = await api.generateReport(assessment, predictionResult);
      setPredictionResult(res.prediction_result);
      setReport(res);
      toast({
        title: "AI Report Generated",
        description: "Your 6-section personalized financial report is ready.",
        variant: "success",
      });
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : "Unable to generate AI report. Check backend and GEMINI_API_KEY.";
      setError(msg);
      toast({ title: "Report Generation Failed", description: msg, variant: "error" });
    } finally {
      setGenerating(false);
    }
  };

  const handleDownloadPdf = () => {
    if (!report || !predictionResult) return;
    const doc = new jsPDF({ unit: "pt", format: "a4" });
    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 44;
    const maxWidth = pageWidth - margin * 2;
    let y = 52;

    const addText = (text: string, fontSize: number, bold = false, gap = 16) => {
      doc.setFont("helvetica", bold ? "bold" : "normal");
      doc.setFontSize(fontSize);
      const lines = doc.splitTextToSize(text, maxWidth) as string[];
      for (const line of lines) {
        if (y > 780) {
          doc.addPage();
          y = 52;
        }
        doc.text(line, margin, y);
        y += fontSize + 4;
      }
      y += gap - 8;
    };

    addText("FinPulse — AI Financial Health Report", 18, true, 18);
    addText(
      `Predicted Financial Health: ${predictionResult.prediction} (${(
        predictionResult.confidence * 100
      ).toFixed(1)}% model confidence)`,
      11,
      true,
      14
    );
    addText(
      `Department: ${assessment.department} | Gross Salary: ${formatINR(
        assessment.monthly_salary
      )} | In-Hand: ${formatINR(metrics.net_salary)} | Disposable: ${formatINR(
        metrics.disposable_income
      )}`,
      10,
      false,
      20
    );

    for (const sec of report.sections) {
      addText(`${sec.number}. ${sec.title}`, 13, true, 10);
      const cleanBody = sec.content.replace(/[*`#]/g, "").trim();
      addText(cleanBody, 10, false, 16);
    }

    addText(
      "Disclaimer: Model confidence is not a guarantee. This assessment is for informational and educational purposes only and does not constitute professional financial advice.",
      8.5,
      false,
      10
    );

    doc.save("finpulse-financial-health-report.pdf");
    toast({ title: "PDF Downloaded", variant: "success" });
  };

  const probData = predictionResult
    ? Object.entries(predictionResult.probabilities)
        .map(([name, value]) => ({
          name,
          pct: Number((value * 100).toFixed(2)),
        }))
        .sort((a, b) => a.pct - b.pct)
    : [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            AI Financial Health Report
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Predictive health results paired with plain-language guidance generated via LangChain & Gemini.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {report && (
            <Button variant="secondary" onClick={handleDownloadPdf}>
              <Download className="h-4 w-4" />
              Download PDF
            </Button>
          )}
          <Button variant="secondary" onClick={() => navigate("/assistant")}>
            <Bot className="h-4 w-4" />
            Ask AI Assistant
          </Button>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 dark:border-rose-500/40 dark:bg-rose-500/10 dark:text-rose-300">
          <AlertTriangle className="h-4 w-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
          <p>{error}</p>
        </div>
      )}

      {/* Prediction Section */}
      {!predictionResult ? (
        <Card className="p-8 sm:p-10 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-mint-400/15 dark:text-mint-400">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div className="space-y-1.5 max-w-md mx-auto">
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              No Prediction Generated Yet
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Run the trained predictive model on your current assessment profile to see your predicted financial health and class probabilities.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <Button variant="secondary" onClick={() => navigate("/assessment")}>
              Edit Assessment
            </Button>
            <Button onClick={handleRunPrediction} disabled={predicting}>
              {predicting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Analyzing Profile...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Assess Financial Health
                </>
              )}
            </Button>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          {/* Prediction + Confidence */}
          <Card className="p-6 flex flex-col justify-between space-y-5">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                ML Prediction (Source of Truth)
              </span>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <h2 className="font-display text-3xl font-bold text-emerald-600 dark:text-mint-400">
                  {predictionResult.prediction}
                </h2>
                <Badge tone="mint">ML Verified</Badge>
              </div>
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Generated directly from the trained ML pipeline using your 20 validated financial & demographic features.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200/90 bg-slate-50/80 dark:border-navy-700/80 dark:bg-navy-900/80 p-4 flex items-center gap-4">
              <ConfidenceRing
                pct={predictionResult.confidence * 100}
                trackColor={chartTheme.trackColor}
              />
              <div className="space-y-1">
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-300">
                  Model Confidence
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-500 leading-relaxed">
                  Confidence reflects classifier probability, not a financial guarantee.
                </p>
              </div>
            </div>
          </Card>

          {/* Class Probability Distribution */}
          <Card className="lg:col-span-2">
            <CardHeader
              title="Class Probability Distribution"
              subtitle="Likelihood assigned by the predictive classifier across all financial health classes"
            />
            <div className="h-[230px] px-4 pb-4">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={probData}
                  layout="vertical"
                  margin={{ top: 5, right: 32, left: 20, bottom: 5 }}
                >
                  <CartesianGrid
                    stroke={chartTheme.gridColor}
                    strokeDasharray="3 3"
                    horizontal={false}
                  />
                  <XAxis
                    type="number"
                    domain={[0, 100]}
                    tick={{ fill: chartTheme.axisColor, fontSize: 11 }}
                    tickFormatter={(v) => `${v}%`}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={110}
                    tick={{ fill: chartTheme.labelColor, fontSize: 12 }}
                  />
                  <Tooltip
                    contentStyle={chartTheme.tooltipStyle}
                    itemStyle={chartTheme.tooltipItemStyle}
                    formatter={(value: number) => [`${value.toFixed(2)}%`, "Probability"]}
                  />
                  <Bar dataKey="pct" radius={[0, 6, 6, 0]} maxBarSize={26}>
                    {probData.map((entry) => (
                      <Cell
                        key={entry.name}
                        fill={
                          entry.name === predictionResult.prediction
                            ? "#10B981"
                            : chartTheme.mutedBar
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      )}

      {/* AI Report Section */}
      {predictionResult && (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100">
                Personalized AI Financial Breakdown
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Six-section plain-language report grounded in your exact numbers and model output.
              </p>
            </div>

            <Button
              onClick={handleGenerateReport}
              disabled={generating}
              variant={report ? "secondary" : "primary"}
            >
              {generating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Generating AI Report...
                </>
              ) : report ? (
                <>
                  <RefreshCw className="h-4 w-4" />
                  Regenerate Report
                </>
              ) : (
                <>
                  <FileText className="h-4 w-4" />
                  Generate Personalized AI Insights
                </>
              )}
            </Button>
          </div>

          {generating && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {Array.from({ length: 6 }).map((_, idx) => (
                <Card key={idx} className="p-5 space-y-3">
                  <Skeleton className="h-5 w-44" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-5/6" />
                  <Skeleton className="h-4 w-4/6" />
                </Card>
              ))}
            </div>
          )}

          {!generating && report && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {report.sections.map((section) => (
                <Card key={section.id} className="p-5 space-y-3">
                  <div className="flex items-center gap-2.5 border-b border-slate-200/80 dark:border-navy-700/70 pb-3">
                    <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 dark:bg-mint-400/15 font-display text-xs font-bold dark:text-mint-400">
                      {section.number}
                    </span>
                    <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                      {section.title}
                    </h3>
                  </div>
                  <div className="space-y-2.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    <StructuredReportContent content={section.content} />
                  </div>
                </Card>
              ))}
            </div>
          )}

          {/* Educational Disclaimer */}
          <Card className="p-4 border-amber-200 bg-amber-50/70 dark:border-gold-500/25 dark:bg-gold-500/5">
            <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
              <strong className="text-amber-700 dark:text-gold-400">Educational Notice:</strong>{" "}
              Model confidence is not a guarantee. This assessment is generated by an automated ML model and an AI language model for informational and educational purposes only, and does not constitute professional financial advice.
            </p>
          </Card>
        </div>
      )}
    </div>
  );
}

function ConfidenceRing({ pct, trackColor }: { pct: number; trackColor: string }) {
  const clamped = Math.max(0, Math.min(100, pct));
  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative flex h-16 w-16 shrink-0 items-center justify-center">
      <svg className="h-16 w-16 -rotate-90" viewBox="0 0 64 64">
        <circle
          cx="32"
          cy="32"
          r={radius}
          fill="none"
          stroke={trackColor}
          strokeWidth="5"
        />
        <circle
          cx="32"
          cy="32"
          r={radius}
          fill="none"
          stroke="#10B981"
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <span className="absolute font-display text-xs font-bold text-slate-900 dark:text-slate-100 tabular-nums">
        {clamped.toFixed(0)}%
      </span>
    </div>
  );
}

function StructuredReportContent({ content }: { content: string }) {
  const lines = content.split("\n");
  const elements: JSX.Element[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i].trim();

    if (!line) {
      i++;
      continue;
    }

    // Markdown table block
    if (line.startsWith("|")) {
      const tableLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        tableLines.push(lines[i].trim());
        i++;
      }
      const rows = tableLines
        .filter((l) => !/^\|[\s\-:|]+\|$/.test(l))
        .map((l) =>
          l
            .split("|")
            .slice(1, -1)
            .map((cell) => cell.trim())
        );

      if (rows.length > 0) {
        const [header, ...body] = rows;
        elements.push(
          <div
            key={`tbl-${i}`}
            className="overflow-x-auto rounded-xl border border-slate-200 bg-slate-50/70 dark:border-navy-700/80 dark:bg-navy-900/70"
          >
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-navy-700/80 text-slate-500 dark:text-slate-400">
                  {header.map((h, idx) => (
                    <th key={idx} className="px-3 py-2 text-left font-semibold">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {body.map((row, rIdx) => (
                  <tr
                    key={rIdx}
                    className="border-b border-slate-200/60 dark:border-navy-800/70 last:border-none"
                  >
                    {row.map((cell, cIdx) => (
                      <td
                        key={cIdx}
                        className="px-3 py-2 text-slate-700 dark:text-slate-200 tabular-nums"
                      >
                        {renderInlineFormatting(cell)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      }
      continue;
    }

    // Text bar meter lines
    if (line.includes("█") || line.includes("░")) {
      elements.push(
        <div
          key={`bar-${i}`}
          className="rounded-lg bg-slate-100 border border-slate-200 text-emerald-700 dark:bg-navy-900/80 dark:border-navy-700/60 dark:text-mint-400 px-3 py-1.5 font-mono text-xs overflow-x-auto"
        >
          {line}
        </div>
      );
      i++;
      continue;
    }

    // Bullet item
    if (line.startsWith("- ") || line.startsWith("* ")) {
      elements.push(
        <div key={`li-${i}`} className="flex items-start gap-2.5">
          <span className="mt-2 h-1.5 w-1.5 rounded-full bg-emerald-500 dark:bg-mint-400 shrink-0" />
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {renderInlineFormatting(line.slice(2))}
          </p>
        </div>
      );
      i++;
      continue;
    }

    // Regular paragraph
    elements.push(
      <p key={`p-${i}`} className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
        {renderInlineFormatting(line)}
      </p>
    );
    i++;
  }

  return <>{elements}</>;
}

function renderInlineFormatting(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={idx} className="font-semibold text-slate-900 dark:text-slate-100">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}
