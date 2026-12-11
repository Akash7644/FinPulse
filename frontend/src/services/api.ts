import type {
  AssessmentInput,
  CalculatedMetrics,
  ChatMessage,
  HealthStatus,
  PredictResponse,
  PredictionResult,
  ReportResponse,
} from "@/types/financial";

const API_BASE = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, "") ?? "";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function request<T>(path: string, init?: RequestInit, timeoutMs = 90000): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      headers: {
        "Content-Type": "application/json",
        ...(init?.headers ?? {}),
      },
      signal: controller.signal,
      ...init,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new ApiError(
        "Request timed out. If the backend server is waking up from sleep, please wait a few seconds and try again.",
        408
      );
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }

  if (!response.ok) {
    let detail = `Request failed (${response.status})`;
    try {
      const body = await response.json();
      if (typeof body?.detail === "string") {
        detail = body.detail;
      } else if (Array.isArray(body?.detail) && body.detail[0]?.msg) {
        detail = body.detail[0].msg;
      }
    } catch {
      // keep default detail
    }
    throw new ApiError(detail, response.status);
  }

  return (await response.json()) as T;
}

export const api = {
  getHealth: () => request<HealthStatus>("/api/health"),

  validateAssessment: (assessment: AssessmentInput) =>
    request<{ valid: boolean; metrics: CalculatedMetrics }>("/api/assessment/validate", {
      method: "POST",
      body: JSON.stringify(assessment),
    }),

  predictAssessment: (assessment: AssessmentInput) =>
    request<PredictResponse>("/api/assessment/predict", {
      method: "POST",
      body: JSON.stringify(assessment),
    }),

  generateReport: (assessment: AssessmentInput, predictionResult?: PredictionResult | null) =>
    request<ReportResponse>(
      "/api/assessment/report",
      {
        method: "POST",
        body: JSON.stringify({
          assessment,
          prediction_result: predictionResult ?? null,
        }),
      },
      90000
    ),

  sendChatMessage: (params: {
    message: string;
    history: ChatMessage[];
    assessment?: AssessmentInput | null;
    predictionResult?: PredictionResult | null;
    reportMarkdown?: string | null;
  }) =>
    request<{ reply: string }>(
      "/api/chat/message",
      {
        method: "POST",
        body: JSON.stringify({
          message: params.message,
          history: params.history.map((m) => ({ role: m.role, content: m.content })),
          assessment: params.assessment ?? null,
          prediction_result: params.predictionResult ?? null,
          report_markdown: params.reportMarkdown ?? null,
        }),
      },
      90000
    ),
};
