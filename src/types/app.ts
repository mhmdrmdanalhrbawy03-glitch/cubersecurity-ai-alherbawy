export type SectionId =
  | "home"
  | "hemaya"
  | "find-phone"
  | "formata"
  | "academy"
  | "awareness"
  | "ide"
  | "languages"
  | "web"
  | "tools"
  | "assistant"
  | "accounts"
  | "learn"
  | "about";

export type ToolId =
  | "password"
  | "generator"
  | "headers"
  | "url"
  | "code"
  | "secrets"
  | "jwt-crypto"
  | "phishing"
  | "prompt"
  | "configs"
  | "subnet"
  | "regex"
  | "json-diff"
  | "cron-chmod"
  | "http-ports"
  | "log-analyzer"
  | "image-forensics"
  | "phone-codes"
  | "history";

export type AssistantMode =
  | "hemaya"
  | "formata"
  | "tutor"
  | "web-builder"
  | "debugger"
  | "architect"
  | "ai-mentor"
  | "security"
  | "ctf-coach";

export type ThinkingDepth = "low" | "medium" | "high";

export type RiskLevel = "safe" | "low" | "medium" | "high" | "critical";

export interface ScanHistoryItem {
  id: string;
  toolId: ToolId;
  toolName: string;
  summary: string;
  riskLevel: RiskLevel;
  timestamp: string;
}

export interface HeaderCheckResult {
  header: string;
  label: string;
  present: boolean;
  value: string | null;
  weight: number;
  severity: "low" | "medium" | "high";
  recommendation: string;
}

export interface UrlHeadersScanResponse {
  finalUrl: string;
  statusCode: number;
  redirects: number;
  isHttps: boolean;
  score: number;
  checks: HeaderCheckResult[];
  leakedInfo: string[];
  serverHeader: string | null;
  poweredBy: string | null;
  checkedAt: string;
}

export interface AiCodeAuditResult {
  summary: string;
  riskLevel: RiskLevel;
  findings: Array<{
    title: string;
    severity: "low" | "medium" | "high" | "critical";
    explanation: string;
    fix: string;
  }>;
  fixedCode: string;
  bestPractices: string[];
}

export interface AiPromptSecurityResult {
  summary: string;
  riskLevel: RiskLevel;
  risks: Array<{
    title: string;
    severity: "low" | "medium" | "high" | "critical";
    reason: string;
  }>;
  hardenedPrompt: string;
  defenses: string[];
}

export interface AiPhishingResult {
  summary: string;
  riskLevel: RiskLevel;
  redFlags: Array<{
    indicator: string;
    explanation: string;
  }>;
  recommendedActions: string[];
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  timestamp: string;
}

export interface SavedConversation {
  id: string;
  title: string;
  mode: AssistantMode;
  preview: string;
  messages: ChatMessage[];
  updatedAt: string;
}

export interface UserProgress {
  displayName: string;
  completedLessonIds: string[];
  completedChecklistIds: string[];
  completedLanguageIds: string[];
}
