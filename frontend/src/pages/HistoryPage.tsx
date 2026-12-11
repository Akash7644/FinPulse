import { useNavigate } from "react-router-dom";
import { ArrowUpRight, History, Trash2 } from "lucide-react";
import { Badge, Button, Card, EmptyState } from "@/components/ui/primitives";
import { useAssessment } from "@/contexts/AssessmentContext";
import { useToast } from "@/contexts/ToastContext";
import { formatINR, formatPercent } from "@/utils/formatters";

export function HistoryPage() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { history, loadFromHistory, deleteHistoryItem } = useAssessment();

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Assessment History
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Assessments you have run and saved in this browser workspace.
          </p>
        </div>

        <Button onClick={() => navigate("/assessment")}>New Assessment</Button>
      </div>

      {history.length === 0 ? (
        <EmptyState
          icon={<History className="h-6 w-6" />}
          title="No Saved Assessments Yet"
          description="Complete a financial health assessment to store your results here for quick comparison and review."
          action={
            <Button onClick={() => navigate("/assessment")}>Start Financial Assessment</Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {history.map((item) => (
            <Card
              key={item.id}
              className="p-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between hover:border-slate-300 dark:hover:border-navy-600 transition-colors"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="mint">{item.predictionResult.prediction}</Badge>
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-400 tabular-nums">
                    {(item.predictionResult.confidence * 100).toFixed(1)}% confidence
                  </span>
                  <span className="text-xs text-slate-300 dark:text-slate-600">•</span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {new Date(item.createdAt).toLocaleString()}
                  </span>
                </div>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-200">
                  {item.assessment.department} • Gross {formatINR(item.assessment.monthly_salary)}{" "}
                  • In-Hand {formatINR(item.metrics.net_salary)}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  Expenses {formatINR(item.metrics.total_expenditure)} • Savings + Investments{" "}
                  {formatPercent(item.metrics.combined_savings_rate)} • Debt Burden{" "}
                  {formatPercent(item.metrics.debt_burden_index)}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    loadFromHistory(item);
                    toast({ title: "Assessment Loaded", variant: "success" });
                    navigate("/report");
                  }}
                >
                  Open
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => {
                    deleteHistoryItem(item.id);
                    toast({ title: "Removed from History", variant: "info" });
                  }}
                  aria-label="Delete assessment"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
