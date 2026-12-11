import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type {
  AssessmentInput,
  CalculatedMetrics,
  ChatMessage,
  PredictionResult,
  ReportResponse,
  SavedAssessmentRecord,
} from "@/types/financial";
import { computeMetrics, DEFAULT_ASSESSMENT } from "@/utils/formatters";

const STORAGE_KEY = "finpulse_workspace_v2";

interface PersistedState {
  assessment: AssessmentInput;
  predictionResult: PredictionResult | null;
  report: ReportResponse | null;
  chatMessages: ChatMessage[];
  history: SavedAssessmentRecord[];
}

interface AssessmentContextValue {
  assessment: AssessmentInput;
  metrics: CalculatedMetrics;
  predictionResult: PredictionResult | null;
  report: ReportResponse | null;
  chatMessages: ChatMessage[];
  history: SavedAssessmentRecord[];
  updateAssessment: (patch: Partial<AssessmentInput>) => void;
  setFullAssessment: (next: AssessmentInput) => void;
  setPredictionResult: (result: PredictionResult | null) => void;
  setReport: (report: ReportResponse | null) => void;
  addChatMessage: (message: ChatMessage) => void;
  clearChat: () => void;
  saveToHistory: (prediction: PredictionResult, report?: ReportResponse | null) => void;
  loadFromHistory: (record: SavedAssessmentRecord) => void;
  deleteHistoryItem: (id: string) => void;
  resetAll: () => void;
}

const AssessmentContext = createContext<AssessmentContextValue | null>(null);

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      return {
        assessment: { ...DEFAULT_ASSESSMENT, ...(parsed.assessment ?? {}) },
        predictionResult: parsed.predictionResult ?? null,
        report: parsed.report ?? null,
        chatMessages: Array.isArray(parsed.chatMessages) ? parsed.chatMessages : [],
        history: Array.isArray(parsed.history) ? parsed.history : [],
      };
    }
  } catch {
    // ignore corrupted localStorage
  }
  return {
    assessment: DEFAULT_ASSESSMENT,
    predictionResult: null,
    report: null,
    chatMessages: [],
    history: [],
  };
}

export function AssessmentProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedState>(loadInitialState);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }, [state]);

  const metrics = useMemo(() => computeMetrics(state.assessment), [state.assessment]);

  const updateAssessment = useCallback((patch: Partial<AssessmentInput>) => {
    setState((prev) => ({
      ...prev,
      assessment: { ...prev.assessment, ...patch },
      predictionResult: null,
      report: null,
    }));
  }, []);

  const setFullAssessment = useCallback((next: AssessmentInput) => {
    setState((prev) => ({
      ...prev,
      assessment: next,
      predictionResult: null,
      report: null,
    }));
  }, []);

  const setPredictionResult = useCallback((result: PredictionResult | null) => {
    setState((prev) => ({ ...prev, predictionResult: result, report: null }));
  }, []);

  const setReport = useCallback((report: ReportResponse | null) => {
    setState((prev) => ({ ...prev, report }));
  }, []);

  const addChatMessage = useCallback((message: ChatMessage) => {
    setState((prev) => ({
      ...prev,
      chatMessages: [...prev.chatMessages, message],
    }));
  }, []);

  const clearChat = useCallback(() => {
    setState((prev) => ({ ...prev, chatMessages: [] }));
  }, []);

  const saveToHistory = useCallback(
    (prediction: PredictionResult, report?: ReportResponse | null) => {
      setState((prev) => {
        const currentMetrics = computeMetrics(prev.assessment);
        const record: SavedAssessmentRecord = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          createdAt: new Date().toISOString(),
          assessment: prev.assessment,
          metrics: currentMetrics,
          predictionResult: prediction,
          report: report ?? prev.report ?? undefined,
        };
        return {
          ...prev,
          history: [record, ...prev.history].slice(0, 20),
        };
      });
    },
    []
  );

  const loadFromHistory = useCallback((record: SavedAssessmentRecord) => {
    setState((prev) => ({
      ...prev,
      assessment: record.assessment,
      predictionResult: record.predictionResult,
      report: record.report ?? null,
    }));
  }, []);

  const deleteHistoryItem = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      history: prev.history.filter((h) => h.id !== id),
    }));
  }, []);

  const resetAll = useCallback(() => {
    setState({
      assessment: DEFAULT_ASSESSMENT,
      predictionResult: null,
      report: null,
      chatMessages: [],
      history: [],
    });
  }, []);

  const value: AssessmentContextValue = {
    assessment: state.assessment,
    metrics,
    predictionResult: state.predictionResult,
    report: state.report,
    chatMessages: state.chatMessages,
    history: state.history,
    updateAssessment,
    setFullAssessment,
    setPredictionResult,
    setReport,
    addChatMessage,
    clearChat,
    saveToHistory,
    loadFromHistory,
    deleteHistoryItem,
    resetAll,
  };

  return <AssessmentContext.Provider value={value}>{children}</AssessmentContext.Provider>;
}

export function useAssessment() {
  const ctx = useContext(AssessmentContext);
  if (!ctx) {
    throw new Error("useAssessment must be used within AssessmentProvider");
  }
  return ctx;
}
