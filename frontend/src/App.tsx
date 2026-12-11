import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AssessmentProvider } from "@/contexts/AssessmentContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { ToastProvider } from "@/contexts/ToastContext";
import { DashboardLayout } from "@/layouts/DashboardLayout";
import { AnalyticsPage } from "@/pages/AnalyticsPage";
import { AssessmentPage } from "@/pages/AssessmentPage";
import { AssistantPage } from "@/pages/AssistantPage";
import { HistoryPage } from "@/pages/HistoryPage";
import { OverviewPage } from "@/pages/OverviewPage";
import { ReportPage } from "@/pages/ReportPage";
import { SettingsPage } from "@/pages/SettingsPage";

export function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AssessmentProvider>
          <BrowserRouter>
            <Routes>
              <Route element={<DashboardLayout />}>
                <Route path="/" element={<OverviewPage />} />
                <Route path="/assessment" element={<AssessmentPage />} />
                <Route path="/analytics" element={<AnalyticsPage />} />
                <Route path="/report" element={<ReportPage />} />
                <Route path="/assistant" element={<AssistantPage />} />
                <Route path="/history" element={<HistoryPage />} />
                <Route path="/settings" element={<SettingsPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </AssessmentProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

export default App;
