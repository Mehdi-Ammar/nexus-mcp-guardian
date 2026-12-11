import {
  ActivityIcon,
  LayoutGrid,
  Sun,
  TriangleAlert,
  Zap,
} from "lucide-react";

export type Status = "escalated" | "reviewed" | "dismissed";

export interface Session {
  id: number;
  user: string;
  host: string;
  risk: number;
  critical: boolean;
  severity: string;
  status: Status;
  tags: string[];
  siemInfo: {
    alertCount: number;
    rule: string;
    riskScore: number;
    matchMethod: string;
  } | null;
  reason: string;
  start: string;
  end: string;
  duration: string;
  eventCount: number;
  analystNote: string;
  gru: { error: number; threshold: number };
  hdbscan: { score: number };
  tokens: string[];
  mlScores: {
    gruReconstructionError: number;
    gruThreshold: number;
    gruAnomaly: boolean;
    hdbscanOutlierScore: number;
    hdbscanAnomaly: boolean;
  };
  whyFlagged: {
    title: string;
    color: string;
    desc: string;
  }[];
  finalDecision: string;
}

export interface DashboardSummary {
  totalSessions: number;
  siemAlerts: number;
  mlAlerts: number;
  averageRisk: number;
  maximumRisk: number;
  statusCounts: Record<string, number>;
  severityCounts: Record<string, number>;
}

const API_BASE = "/backend";

function toNumber(value: unknown, fallback = 0): number {
  const numberValue = Number(value);
  return Number.isFinite(numberValue) ? numberValue : fallback;
}

function getSeverity(risk: number): string {
  if (risk >= 85) return "critical";
  if (risk >= 70) return "high";
  if (risk >= 45) return "medium";
  if (risk >= 20) return "low";
  return "normal";
}

function getStatus(raw: any, risk: number): Status {
  const status = String(raw?.status || raw?.analyst_status || "").toLowerCase();

  if (status === "reviewed" || status === "dismissed" || status === "escalated") {
    return status;
  }

  if (risk >= 70) return "escalated";
  if (risk >= 45) return "reviewed";
  return "dismissed";
}

function getTags(raw: any): string[] {
  const tags: string[] = [];

  const correlation = String(raw?.correlation_status || "").toUpperCase();

  if (correlation === "SIEM_AND_ML_CORRELATED") tags.push("SIEM+ML");
  else if (correlation === "SIEM_ONLY") tags.push("SIEM");
  else if (correlation === "ML_ONLY") tags.push("ML ONLY");

  if (raw?.gru_anomaly || raw?.gru_is_anomaly === 1) tags.push("GRU");
  if (raw?.hdbscan_anomaly || raw?.is_anomaly === 1) tags.push("HDBSCAN");

  return tags.length ? tags : ["NORMAL"];
}

function getWhyFlagged(raw: any): Session["whyFlagged"] {
  const items: Session["whyFlagged"] = [];

  if (raw?.gru_anomaly || raw?.gru_is_anomaly === 1) {
    items.push({
      title: "GRU Sequence Anomaly",
      color: "amber",
      desc:
        "The GRU autoencoder reconstruction error exceeded the learned threshold. This means the session sequence differs from normal learned behavior.",
    });
  }

  if (raw?.hdbscan_anomaly || raw?.is_anomaly === 1) {
    items.push({
      title: "HDBSCAN Outlier Detection",
      color: "amber",
      desc:
        "The session was identified as an outlier by the HDBSCAN clustering model. Its statistical features differ from normal session clusters.",
    });
  }

  if (raw?.siem_alert_count || raw?.siem_rule || raw?.siem_rule_names) {
    items.push({
      title: "SIEM Rule Match",
      color: "amber",
      desc:
        "Elastic Security generated one or more alerts that matched this session. This means the activity matched a known detection rule.",
    });
  }

  if (!items.length) {
    items.push({
      title: "No Major Alert",
      color: "emerald",
      desc: "No strong SIEM or ML anomaly reason was attached to this session.",
    });
  }

  return items;
}

export function mapBackendSession(raw: any): Session {
  const risk = toNumber(
    raw?.risk_score ??
      raw?.final_risk_score ??
      raw?.correlated_risk_score ??
      raw?.hybrid_score,
    0
  );

  const id = toNumber(raw?.session_id ?? raw?._id, 0);

  const gruError = toNumber(
    raw?.gru_reconstruction_error ?? raw?.reconstruction_error,
    0
  );

  const gruThreshold = toNumber(raw?.gru_threshold, 0);

  const hdbscanScore = toNumber(
    raw?.hdbscan_outlier_score ?? raw?.outlier_score,
    0
  );

  const tokens =
    Array.isArray(raw?.tokens)
      ? raw.tokens
      : String(raw?.token_sequence || "")
          .split(/[,\s]+/)
          .filter(Boolean);

  const ruleName =
    raw?.siem_rule_names ||
    raw?.siem_rule ||
    raw?.rule_name ||
    "No SIEM rule";

  return {
    id,
    user: raw?.user || raw?.username || raw?.user_name || "unknown",
    host: raw?.host || raw?.hostname || raw?.host_name || "unknown",
    risk,
    critical: risk >= 85,
    severity: getSeverity(risk),
    status: getStatus(raw, risk),
    tags: getTags(raw),

    siemInfo:
      raw?.siem_alert_count || raw?.siem_rule || raw?.siem_rule_names
        ? {
            alertCount: toNumber(raw?.siem_alert_count, 1),
            rule: String(ruleName),
            riskScore: toNumber(raw?.siem_risk_score, risk),
            matchMethod: String(raw?.match_method || "user_host_time"),
          }
        : null,

    reason:
      raw?.reason ||
      raw?.alert_reason ||
      raw?.correlation_reason ||
      "Session analyzed by SIEM and UEBA pipeline.",

    start: raw?.start_time || raw?.session_start || raw?.start || "",
    end: raw?.end_time || raw?.session_end || raw?.end || "",
    duration: raw?.duration || raw?.session_duration || "N/A",
    eventCount: toNumber(raw?.event_count ?? raw?.events_count, tokens.length),

    analystNote:
      raw?.analyst_note ||
      raw?.note ||
      "No analyst note has been added yet.",

    gru: {
      error: gruError,
      threshold: gruThreshold,
    },

    hdbscan: {
      score: hdbscanScore,
    },

    tokens,

    mlScores: {
      gruReconstructionError: gruError,
      gruThreshold,
      gruAnomaly: Boolean(raw?.gru_anomaly || raw?.gru_is_anomaly === 1),
      hdbscanOutlierScore: hdbscanScore,
      hdbscanAnomaly: Boolean(raw?.hdbscan_anomaly || raw?.is_anomaly === 1),
    },

    whyFlagged: getWhyFlagged(raw),

    finalDecision:
      raw?.final_decision ||
      raw?.decision ||
      (risk >= 70
        ? "Escalate for investigation."
        : "Review and classify based on analyst context."),
  };
}

export async function login(username: string, password: string) {
  const response = await fetch(`${API_BASE}/login`, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ username, password }),
  });

  if (!response.ok) {
    throw new Error("Invalid username or password");
  }

  return response.json();
}

export async function logout() {
  const response = await fetch(`${API_BASE}/logout`, {
    method: "POST",
    credentials: "include",
  });

  return response.json();
}

export async function getAuthStatus() {
  const response = await fetch(`${API_BASE}/auth/status`, {
    credentials: "include",
  });

  return response.json();
}

export async function getSummary(): Promise<DashboardSummary> {
  const response = await fetch(`${API_BASE}/summary`, {
    credentials: "include",
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Failed to load dashboard summary");
  }

  return response.json();
}

export async function getSessions(): Promise<Session[]> {
  const response = await fetch(`${API_BASE}/sessions`, {
    credentials: "include",
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Failed to load sessions");
  }

  const data = await response.json();
  const sessions = Array.isArray(data) ? data : data.sessions || [];

  return sessions.map(mapBackendSession);
}

export async function getSession(sessionId: string | number): Promise<Session> {
  const response = await fetch(`${API_BASE}/session/${sessionId}`, {
    credentials: "include",
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Failed to load session details");
  }

  const data = await response.json();

  return mapBackendSession(data);
}

export async function runPipeline() {
  const response = await fetch(`${API_BASE}/run-pipeline`, {
    method: "POST",
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error("Failed to run pipeline");
  }

  return response.json();
}

/*
  Temporary fallback exports.
  Your pages/components can still import these without breaking.
  Later we will update the actual React pages to use getSummary(), getSessions(),
  and getSession() instead of static data.
*/

export const SESSIONS: Session[] = [];

export const STATS = [
  {
    label: "Total Sessions",
    value: "0",
    sub: "Analyzed windows",
    color: "text",
    icon: LayoutGrid,
  },
  {
    label: "SIEM Alerts",
    value: "0",
    sub: "Elastic rule detections",
    color: "amber",
    icon: TriangleAlert,
  },
  {
    label: "ML Alerts",
    value: "0",
    sub: "GRU/HDBSCAN detections",
    color: "indigo",
    icon: Sun,
  },
  {
    label: "Average Risk",
    value: "0",
    sub: "Mean correlated score",
    color: "text",
    icon: ActivityIcon,
  },
  {
    label: "Maximum Risk",
    value: "0",
    sub: "Highest active risk",
    color: "crimson",
    icon: Zap,
  },
];

export const STATUS_CONFIG = {
  escalated: {
    label: "Escalated",
    bg: "var(--color-crimson-dim)",
    border: "var(--color-crimson-mid)",
    text: "var(--color-crimson-bright)",
    dot: "var(--color-crimson)",
  },
  reviewed: {
    label: "Reviewed",
    bg: "var(--color-emerald-dim)",
    border: "var(--color-emerald-mid)",
    text: "var(--color-emerald)",
    dot: "var(--color-emerald)",
  },
  dismissed: {
    label: "Dismissed",
    bg: "var(--color-overlay)",
    border: "var(--color-border-dim)",
    text: "var(--color-text-muted)",
    dot: "var(--color-text-muted)",
  },
};

export const SEVERITY_DATA = [
  {
    label: "Critical",
    color: "#e05c6b",
    glow: "#e05c6b55",
    count: 0,
    sessions: [],
  },
  {
    label: "High",
    color: "#e07c5c",
    glow: "#e07c5c55",
    count: 0,
    sessions: [],
  },
  {
    label: "Medium",
    color: "#e0a35c",
    glow: "#e0a35c55",
    count: 0,
    sessions: [],
  },
  {
    label: "Low",
    color: "#e0c85c",
    glow: "#e0c85c55",
    count: 0,
    sessions: [],
  },
  {
    label: "Normal",
    color: "#4db8a4",
    glow: "#4db8a455",
    count: 0,
    sessions: [],
  },
];

export const RISK_BARS: { id: string; score: number }[] = [];

export const USERS = [];

export const STATS_USERS = [
  {
    label: "Total Users",
    value: "0",
    sub: "Monitored identities",
    color: "text",
  },
  {
    label: "Flagged Users",
    value: "0",
    sub: "At least 1 alert",
    color: "amber",
  },
  {
    label: "High Risk",
    value: "0",
    sub: "Score ≥ 75",
    color: "crimson",
  },
  {
    label: "Active Now",
    value: "0",
    sub: "Sessions in last 24h",
    color: "emerald",
  },
  {
    label: "Total Sessions",
    value: "0",
    sub: "Across all users",
    color: "indigo",
  },
  
];

// ==========================================
// NEXUS MCP GUARDIAN API
// ==========================================

export interface GuardianEvent {
  event_id: string;
  timestamp: string;
  tool_name: string;
  action_type: "read" | "write";
  status: "success" | "failed" | "blocked";
  risk_score: number;
  execution_time_ms: number;
}

export interface GuardianStats {
  total_requests: number;
  successful_requests: number;
  failed_requests: number;
  blocked_requests: number;
  alert_events: number;
}

export interface GuardianFeatures {
  window_seconds: number;
  total_requests: number;
  successful_requests: number;
  failed_requests: number;
  blocked_requests: number;
  write_requests: number;
  unique_tools: number;
  failure_rate: number;
}

export interface GuardianRisk {
  risk_score: number;
  risk_level: "LOW" | "MEDIUM" | "HIGH";
  reasons: string[];
  features: GuardianFeatures;
}

async function guardianFetch<T>(
  endpoint: string,
  signal?: AbortSignal
): Promise<T> {
  const response = await fetch(`/backend/${endpoint}`, {
    cache: "no-store",
    signal,
  });

  if (!response.ok) {
    throw new Error(
      `Guardian API error: ${response.status}`
    );
  }

  return response.json();
}

export function getGuardianStats(signal?: AbortSignal) {
  return guardianFetch<GuardianStats>("stats", signal);
}

export function getGuardianEvents(signal?: AbortSignal) {
  return guardianFetch<GuardianEvent[]>(
    "events?limit=500",
    signal
  );
}

export function getGuardianRisk(signal?: AbortSignal) {
  return guardianFetch<GuardianRisk>("risk", signal);
}

export function getGuardianAlerts(signal?: AbortSignal) {
  return guardianFetch<GuardianEvent[]>(
    "alerts?limit=500",
    signal
  );
}
