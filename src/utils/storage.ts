import type { RiskLevel, ScanHistoryItem } from "../types/app";

const HISTORY_KEY = "madar_scan_history_v1";
const CHECKLIST_KEY = "madar_account_checklist_v1";
const THEME_KEY = "madar_theme_v1";

export function loadScanHistory(): ScanHistoryItem[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 60) : [];
  } catch {
    return [];
  }
}

export function saveScanHistory(items: ScanHistoryItem[]): void {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(items.slice(0, 60)));
  } catch {
    // ignore storage quota errors
  }
}

export function appendScanHistory(item: Omit<ScanHistoryItem, "id" | "timestamp">): ScanHistoryItem[] {
  const next: ScanHistoryItem[] = [
    {
      ...item,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: new Date().toISOString(),
    },
    ...loadScanHistory(),
  ].slice(0, 60);
  saveScanHistory(next);
  return next;
}

export function clearScanHistory(): void {
  try {
    localStorage.removeItem(HISTORY_KEY);
  } catch {
    // ignore
  }
}

export function loadChecklistState(): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(CHECKLIST_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function saveChecklistState(state: Record<string, boolean>): void {
  try {
    localStorage.setItem(CHECKLIST_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}

export function loadThemePreference(): "light" | "dark" {
  try {
    const stored = localStorage.getItem(THEME_KEY);
    if (stored === "dark" || stored === "light") return stored;
    return "light";
  } catch {
    return "light";
  }
}

export function saveThemePreference(theme: "light" | "dark"): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // ignore
  }
}

export function riskLabelAr(level: RiskLevel): string {
  switch (level) {
    case "safe":
      return "آمن";
    case "low":
      return "منخفض";
    case "medium":
      return "متوسط";
    case "high":
      return "مرتفع";
    case "critical":
      return "حرج";
  }
}

export function riskTextClass(level: RiskLevel): string {
  switch (level) {
    case "safe":
      return "text-emerald-700 dark:text-emerald-400";
    case "low":
      return "text-sky-700 dark:text-sky-400";
    case "medium":
      return "text-amber-700 dark:text-amber-400";
    case "high":
      return "text-orange-700 dark:text-orange-400";
    case "critical":
      return "text-red-700 dark:text-red-400";
  }
}

export function riskDotBgClass(level: RiskLevel): string {
  switch (level) {
    case "safe":
      return "bg-emerald-600";
    case "low":
      return "bg-sky-600";
    case "medium":
      return "bg-amber-600";
    case "high":
      return "bg-orange-600";
    case "critical":
      return "bg-red-600";
  }
}
