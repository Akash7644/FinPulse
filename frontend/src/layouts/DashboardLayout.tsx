import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  BarChart3,
  Bot,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  FileText,
  History,
  LayoutDashboard,
  Menu,
  Moon,
  Plus,
  Settings,
  Sun,
  User,
  X,
} from "lucide-react";
import { FloatingAssistant } from "@/components/FloatingAssistant";
import { api } from "@/services/api";
import { useAssessment } from "@/contexts/AssessmentContext";
import { useTheme } from "@/contexts/ThemeContext";
import { cn } from "@/utils/cn";
import { formatINR, formatPercent } from "@/utils/formatters";

const NAV_ITEMS = [
  { to: "/", label: "Overview", icon: LayoutDashboard },
  { to: "/assessment", label: "Financial Assessment", icon: ClipboardList },
  { to: "/analytics", label: "Financial Analytics", icon: BarChart3 },
  { to: "/report", label: "AI Financial Report", icon: FileText },
  { to: "/assistant", label: "AI Financial Assistant", icon: Bot },
  { to: "/history", label: "Assessment History", icon: History },
  { to: "/settings", label: "Settings", icon: Settings },
];

export function DashboardLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { assessment, metrics, predictionResult } = useAssessment();
  const { theme, toggleTheme } = useTheme();

  // Pre-warm the backend on app load (helpful when Render free tier wakes from sleep)
  useEffect(() => {
    api.getHealth().catch(() => {});
  }, []);

  const currentNav = NAV_ITEMS.find((item) => item.to === location.pathname);
  const progressPct = Math.min(Math.max(metrics.combined_savings_rate * 100, 0), 100);

  const SidebarContent = ({ isMobile = false }: { isMobile?: boolean }) => (
    <div className="flex h-full flex-col select-none">
      {/* Brand Header */}
      <div className="flex items-center justify-between border-b border-slate-200/80 dark:border-navy-700/80 px-4 py-4">
        <div
          onClick={() => {
            navigate("/");
            if (isMobile) setMobileOpen(false);
          }}
          className="flex items-center gap-3 overflow-hidden cursor-pointer"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-600 dark:bg-mint-400 font-display text-lg font-bold text-white dark:text-navy-950 shadow-sm">
            ₹
          </div>
          {(!collapsed || isMobile) && (
            <div className="min-w-0">
              <p className="font-display text-base font-bold tracking-tight text-slate-900 dark:text-slate-100 truncate">
                FinPulse
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                Financial Health Advisor
              </p>
            </div>
          )}
        </div>
        {isMobile ? (
          <button
            onClick={() => setMobileOpen(false)}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-navy-800 dark:hover:text-slate-100 transition-colors"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        ) : (
          <button
            onClick={() => setCollapsed((c) => !c)}
            className="hidden lg:flex rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-navy-800 dark:hover:text-slate-100 transition-colors"
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        )}
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {(!collapsed || isMobile) && (
          <p className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            Workspace
          </p>
        )}
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/"}
              onClick={() => isMobile && setMobileOpen(false)}
              className={({ isActive }) =>
                cn(
                  "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition-all duration-150 border",
                  isActive
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-mint-400/12 dark:text-mint-400 dark:border-mint-400/25 shadow-2xs"
                    : "text-slate-600 border-transparent hover:bg-slate-100/80 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-navy-800/80 dark:hover:text-slate-100",
                  collapsed && !isMobile && "justify-center px-2"
                )
              }
              title={collapsed && !isMobile ? item.label : undefined}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
            </NavLink>
          );
        })}

        {/* Live Snapshot Card */}
        {(!collapsed || isMobile) && (
          <div className="mt-6 pt-4 border-t border-slate-200/80 dark:border-navy-700/80">
            <p className="px-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2.5">
              Live Snapshot
            </p>
            <div className="rounded-xl border border-slate-200/90 bg-slate-50/80 dark:border-navy-700/80 dark:bg-navy-900/90 p-3.5 space-y-3">
              <div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500 dark:text-slate-400">
                    Savings + Investment
                  </span>
                  <span className="font-display font-semibold text-emerald-600 dark:text-mint-400 tabular-nums">
                    {formatPercent(metrics.combined_savings_rate)}
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-navy-700">
                  <div
                    className="h-full rounded-full bg-emerald-500 dark:bg-mint-400 transition-all duration-300"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>

              <div className="space-y-1.5 text-xs pt-2 border-t border-slate-200/80 dark:border-navy-700/60">
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">In-hand salary</span>
                  <span className="font-medium text-slate-800 dark:text-slate-200 tabular-nums">
                    {formatINR(metrics.net_salary)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Total expenses</span>
                  <span className="font-medium text-slate-800 dark:text-slate-200 tabular-nums">
                    {formatINR(metrics.total_expenditure)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Disposable</span>
                  <span className="font-medium text-slate-800 dark:text-slate-200 tabular-nums">
                    {formatINR(metrics.disposable_income)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Debt burden</span>
                  <span className="font-medium text-amber-600 dark:text-gold-400 tabular-nums">
                    {formatPercent(metrics.debt_burden_index)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </nav>

      {/* Profile Footer */}
      <div className="border-t border-slate-200/80 dark:border-navy-700/80 p-3">
        <div
          className={cn(
            "flex items-center gap-3 rounded-xl bg-slate-100/80 dark:bg-navy-900/70 border border-slate-200/60 dark:border-navy-700/50 px-3 py-2.5",
            collapsed && !isMobile && "justify-center px-2"
          )}
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 dark:bg-navy-700 dark:text-mint-400">
            <User className="h-4 w-4" />
          </div>
          {(!collapsed || isMobile) && (
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                {assessment.department} Employee
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {predictionResult
                  ? `Health: ${predictionResult.prediction}`
                  : `Age ${assessment.age} • ${assessment.years_of_experience}y exp`}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#f6f8fb] text-slate-900 dark:bg-navy-950 dark:text-slate-100 transition-colors duration-200">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "hidden lg:flex flex-col shrink-0 border-r border-slate-200/90 bg-white dark:border-navy-700/80 dark:bg-navy-900 transition-all duration-200 sticky top-0 h-screen",
          collapsed ? "w-[74px]" : "w-[264px]"
        )}
      >
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 z-40 bg-slate-900/50 dark:bg-black/60 backdrop-blur-xs lg:hidden"
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: "tween", duration: 0.2 }}
              className="fixed inset-y-0 left-0 z-50 w-[272px] border-r border-slate-200 bg-white dark:border-navy-700 dark:bg-navy-900 lg:hidden shadow-2xl"
            >
              <SidebarContent isMobile />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* Top Navigation Bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200/90 bg-white/85 dark:border-navy-700/80 dark:bg-navy-950/85 backdrop-blur-md px-4 py-3 sm:px-6 lg:px-8 transition-colors duration-200">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-navy-800 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-2 lg:hidden">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-600 dark:bg-mint-400 font-display text-sm font-bold text-white dark:text-navy-950">
                ₹
              </div>
              <span className="font-display font-bold text-slate-900 dark:text-slate-100">
                FinPulse
              </span>
            </div>

            <div className="hidden lg:flex items-center gap-2 text-sm">
              <span className="text-xs font-medium text-slate-400 dark:text-slate-500">
                FinPulse
              </span>
              <span className="text-slate-300 dark:text-slate-600">/</span>
              <span className="font-display text-sm font-semibold text-slate-800 dark:text-slate-100">
                {currentNav?.label ?? "Dashboard"}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5">
            {/* Active Profile Pill */}
            <div className="hidden md:flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 dark:border-navy-700 dark:bg-navy-900/90 px-3 py-1 text-xs text-slate-600 dark:text-slate-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 dark:bg-mint-400" />
              <span className="font-medium">{assessment.department}</span>
              <span className="text-slate-300 dark:text-slate-600">•</span>
              <span className="tabular-nums">{formatINR(metrics.net_salary)} in-hand</span>
            </div>

            {/* Prediction Status Badge */}
            {predictionResult && (
              <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 dark:bg-mint-400/15 dark:border-mint-400/30 dark:text-mint-400 px-2.5 py-1 text-xs font-medium">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 dark:bg-mint-400" />
                {predictionResult.prediction}
              </span>
            )}

            {/* New Assessment Shortcut */}
            {location.pathname !== "/assessment" && (
              <button
                onClick={() => navigate("/assessment")}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 dark:bg-mint-400/15 dark:border dark:border-mint-400/30 dark:text-mint-400 dark:hover:bg-mint-400/25 px-3 py-1.5 text-xs font-medium transition-colors shadow-2xs"
              >
                <Plus className="h-3.5 w-3.5" />
                New Assessment
              </button>
            )}

            {/* Theme Toggle Button */}
            <button
              type="button"
              onClick={toggleTheme}
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:border-navy-700 dark:bg-navy-900 dark:text-slate-300 dark:hover:bg-navy-800 dark:hover:text-mint-400 transition-colors"
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4 text-slate-700" />
              )}
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 max-w-[1440px] w-full mx-auto pb-24">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18 }}
          >
            <Outlet />
          </motion.div>
        </main>
      </div>

      {/* Globally Mounted Floating AI Assistant */}
      <FloatingAssistant />
    </div>
  );
}
