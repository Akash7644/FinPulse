import React, { useEffect, useState } from "react";
import { Moon, RefreshCw, RotateCcw, Server, Sun } from "lucide-react";
import { Badge, Button, Card, CardHeader } from "@/components/ui/primitives";
import { useAssessment } from "@/contexts/AssessmentContext";
import { useTheme } from "@/contexts/ThemeContext";
import { useToast } from "@/contexts/ToastContext";
import { api } from "@/services/api";
import type { HealthStatus } from "@/types/financial";
import { cn } from "@/utils/cn";

export function SettingsPage() {
  const { resetAll } = useAssessment();
  const { theme, setTheme } = useTheme();
  const { toast } = useToast();

  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [checking, setChecking] = useState(false);
  const [healthError, setHealthError] = useState<string | null>(null);

  const checkHealth = async () => {
    setChecking(true);
    setHealthError(null);
    try {
      const res = await api.getHealth();
      setHealth(res);
    } catch {
      setHealth(null);
      setHealthError("Cannot reach FastAPI backend. Ensure uvicorn is running.");
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => {
    checkHealth();
  }, []);

  const handleReset = () => {
    resetAll();
    toast({
      title: "Workspace Reset",
      description:
        "Restored default inputs and cleared local prediction, report, chat, and history.",
      variant: "info",
    });
  };

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Settings & System Status
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Configure appearance, verify backend ML model readiness, and manage local workspace data.
        </p>
      </div>

      {/* Theme Preferences Card */}
      <Card>
        <CardHeader
          title="Appearance & Theme"
          subtitle="Choose your preferred interface theme (saved automatically in your browser)"
        />
        <div className="px-5 pb-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setTheme("light")}
            className={cn(
              "flex items-center gap-3 rounded-xl border p-3.5 text-left transition-all",
              theme === "light"
                ? "border-emerald-500 bg-emerald-50/70 ring-1 ring-emerald-500/30"
                : "border-slate-200 bg-slate-50/60 hover:border-slate-300 dark:border-navy-700 dark:bg-navy-900/60 dark:hover:border-navy-600"
            )}
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-100 text-amber-600 dark:bg-navy-800 dark:text-amber-400">
              <Sun className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Light Mode
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Clean off-white & crisp slate surface
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setTheme("dark")}
            className={cn(
              "flex items-center gap-3 rounded-xl border p-3.5 text-left transition-all",
              theme === "dark"
                ? "border-mint-400 bg-mint-400/10 ring-1 ring-mint-400/30"
                : "border-slate-200 bg-slate-50/60 hover:border-slate-300 dark:border-navy-700 dark:bg-navy-900/60 dark:hover:border-navy-600"
            )}
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-200 text-slate-700 dark:bg-navy-800 dark:text-mint-400">
              <Moon className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Dark Mode
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Deep navy & charcoal fintech palette
              </p>
            </div>
          </button>
        </div>
      </Card>

      {/* Backend Health Card */}
      <Card>
        <CardHeader
          title="Backend & Model Status"
          subtitle="Live health check from FastAPI (/api/health)"
          action={
            <Button variant="secondary" size="sm" onClick={checkHealth} disabled={checking}>
              <RefreshCw className={`h-3.5 w-3.5 ${checking ? "animate-spin" : ""}`} />
              Refresh
            </Button>
          }
        />
        <div className="px-5 pb-5 space-y-3">
          {healthError ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-700 dark:border-rose-500/40 dark:bg-rose-500/10 dark:text-rose-300">
              {healthError}
            </div>
          ) : health ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <StatusRow
                label="API Service"
                badge={<Badge tone="mint">{health.status.toUpperCase()}</Badge>}
              />
              <StatusRow
                label="ML Prediction Pipeline"
                badge={
                  <Badge tone={health.model_loaded ? "mint" : "rose"}>
                    {health.model_loaded
                      ? `Loaded (${health.feature_count} features)`
                      : "Not Loaded"}
                  </Badge>
                }
              />
              <StatusRow
                label="Gemini AI Key"
                badge={
                  <Badge tone={health.ai_configured ? "mint" : "gold"}>
                    {health.ai_configured ? "Configured" : "Missing GEMINI_API_KEY"}
                  </Badge>
                }
              />
              <StatusRow
                label="API Version"
                badge={<Badge tone="neutral">v{health.version}</Badge>}
              />
            </div>
          ) : (
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <Server className="h-4 w-4 animate-pulse" />
              Checking backend status...
            </div>
          )}
        </div>
      </Card>

      {/* Workspace Data */}
      <Card>
        <CardHeader
          title="Workspace Data"
          subtitle="Reset local form values, saved history, and active chat session"
        />
        <div className="px-5 pb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md">
            Your inputs and assessment history are stored locally in your browser so you do not lose progress between steps.
          </p>
          <Button variant="danger" size="sm" onClick={handleReset}>
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Local Data
          </Button>
        </div>
      </Card>

      {/* Disclaimer */}
      <Card className="p-5">
        <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-200 mb-1.5">
          Educational & Model Disclaimer
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
          FinPulse combines a machine learning classification pipeline with Google Gemini via LangChain for educational financial wellness insights. Model confidence is not a guarantee, and generated guidance is not professional financial, tax, or investment advice.
        </p>
      </Card>
    </div>
  );
}

function StatusRow({ label, badge }: { label: string; badge: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-slate-200/90 bg-slate-50/70 dark:border-navy-700/80 dark:bg-navy-900/70 px-3.5 py-2.5">
      <span className="text-xs font-medium text-slate-700 dark:text-slate-300">{label}</span>
      {badge}
    </div>
  );
}
