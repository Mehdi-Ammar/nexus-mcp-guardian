
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";

import {
  ActivityIcon,
  LayoutGrid,
  TriangleAlert,
  ShieldCheck,
  ShieldAlert,
  Zap,
  CheckCircle2,
  XCircle,
} from "lucide-react";

import {
  getGuardianStats,
  getGuardianEvents,
  getGuardianRisk,
  type GuardianStats,
  type GuardianEvent,
  type GuardianRisk,
} from "../../data";

const PANEL = {
  background: "var(--color-surface)",
  border: "1px solid var(--color-border-subtle)",
};

const MUTED = {
  color: "var(--color-text-muted)",
};

function riskColor(score: number) {
  if (score >= 60) return "#e05c6b";
  if (score >= 30) return "#e0a35c";
  return "#4db8a4";
}

function statusColor(status: string) {
  if (status === "blocked") return "#e05c6b";
  if (status === "failed") return "#e0a35c";
  return "#4db8a4";
}

function formatTime(value: string) {
  return new Date(value).toLocaleTimeString();
}

const Main = () => {
  const pageRef = useRef<HTMLDivElement>(null);

  const [stats, setStats] =
    useState<GuardianStats | null>(null);

  const [events, setEvents] =
    useState<GuardianEvent[]>([]);

  const [risk, setRisk] =
    useState<GuardianRisk | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastUpdate, setLastUpdate] = useState("");

  const [selectedSeverity, setSelectedSeverity] =
    useState<string | null>(null);

  // Automatic dashboard refresh
  useEffect(() => {
    const controller = new AbortController();

    let active = true;
    let timer: ReturnType<typeof setTimeout>;

    async function loadDashboard() {
      try {
        const [statsData, eventsData, riskData] =
          await Promise.all([
            getGuardianStats(controller.signal),
            getGuardianEvents(controller.signal),
            getGuardianRisk(controller.signal),
          ]);

        if (!active) return;

        setStats(statsData);
        setEvents(eventsData);
        setRisk(riskData);

        setError("");

        setLastUpdate(
          new Date().toLocaleTimeString()
        );

      } catch (err) {
        if (!active) return;

        setError(
          err instanceof Error
            ? err.message
            : "Guardian API unavailable."
        );

      } finally {
        if (active) {
          setLoading(false);

          timer = setTimeout(
            loadDashboard,
            2000
          );
        }
      }
    }

    loadDashboard();

    return () => {
      active = false;
      controller.abort();
      clearTimeout(timer);
    };
  }, []);

  // Initial animation
  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from(".stat-card", {
        y: 20,
        opacity: 0,
        duration: 0.55,
        stagger: 0.08,
        ease: "power3.out",
      });
    }, pageRef);

    return () => ctx.revert();
  }, []);

  const currentRisk = risk?.risk_score ?? 0;

  const averageRisk = useMemo(() => {
    if (!events.length) return 0;

    return Math.round(
      events.reduce(
        (sum, event) => sum + event.risk_score,
        0
      ) / events.length
    );
  }, [events]);

  const cards = [
    {
      label: "Total MCP Requests",
      value: stats?.total_requests ?? 0,
      sub: "Recorded tool executions",
      color: "var(--color-text-primary)",
      icon: LayoutGrid,
    },
    {
      label: "Blocked Operations",
      value: stats?.blocked_requests ?? 0,
      sub: "Rejected tool executions",
      color: "#e05c6b",
      icon: ShieldAlert,
    },
    {
      label: "Security Alerts",
      value: stats?.alert_events ?? 0,
      sub: "Elevated risk or blocked events",
      color: "#e0a35c",
      icon: TriangleAlert,
    },
    {
      label: "Average Risk",
      value: averageRisk,
      sub: `Last ${events.length} events`,
      color: "#a78bfa",
      icon: ActivityIcon,
    },
    {
      label: "Current Risk",
      value: `${currentRisk}/100`,
      sub: `${risk?.risk_level ?? "UNKNOWN"} — last 60s`,
      color: riskColor(currentRisk),
      icon: Zap,
    },
  ];

  const statusRows = [
    {
      label: "Successful",
      sub: "Completed operations",
      count: stats?.successful_requests ?? 0,
      color: "#4db8a4",
      icon: CheckCircle2,
    },
    {
      label: "Failed",
      sub: "Execution errors",
      count: stats?.failed_requests ?? 0,
      color: "#e0a35c",
      icon: XCircle,
    },
    {
      label: "Blocked",
      sub: "Security restrictions",
      count: stats?.blocked_requests ?? 0,
      color: "#e05c6b",
      icon: ShieldAlert,
    },
    {
      label: "Alert Events",
      sub: "May overlap other statuses",
      count: stats?.alert_events ?? 0,
      color: "#a78bfa",
      icon: TriangleAlert,
    },
  ];

  const riskBars = useMemo(
    () => events.slice(0, 40).reverse(),
    [events]
  );

  const severityData = useMemo(() => [
    {
      label: "High",
      color: "#e05c6b",
      events: events.filter(
        (e) => e.risk_score >= 60
      ),
    },
    {
      label: "Medium",
      color: "#e0a35c",
      events: events.filter(
        (e) =>
          e.risk_score >= 30 &&
          e.risk_score < 60
      ),
    },
    {
      label: "Low",
      color: "#4db8a4",
      events: events.filter(
        (e) => e.risk_score < 30
      ),
    },
  ], [events]);

  let donutOffset = 0;

  return (
    <div
      ref={pageRef}
      className="p-6 md:p-8 max-w-350 mx-auto space-y-5"
    >
      {/* Live monitoring header */}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold flex items-center gap-2">
            <ShieldCheck
              size={23}
              color="#a78bfa"
            />
            Nexus MCP Guardian
          </h1>

          <p className="text-xs mt-1" style={MUTED}>
            MCP behavioral security monitoring
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs">
          <span
            style={{
              color: error
                ? "#e05c6b"
                : loading
                  ? "#e0a35c"
                  : "#4db8a4",
            }}
          >
            ● {error ? "Disconnected" : loading ? "Connecting" : "Live monitoring"}
          </span>

          <span style={MUTED}>
            {lastUpdate}
          </span>
        </div>
      </div>

      {loading && (
        <div className="rounded-xl p-4" style={PANEL}>
          Connecting to Guardian API...
        </div>
      )}

      {error && (
        <div
          className="rounded-xl p-4 text-sm"
          style={{
            background: "#e05c6b18",
            border: "1px solid #e05c6b55",
            color: "#e05c6b",
          }}
        >
          {error}
          {stats && " — displaying last successful update."}
        </div>
      )}

      {/* KPI cards */}

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {cards.map((card) => {
          const Icon = card.icon;

          return (
            <div
              key={card.label}
              className="stat-card rounded-2xl px-5 py-4 flex flex-col gap-2"
              style={PANEL}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className="text-[10.5px] uppercase tracking-wider"
                  style={MUTED}
                >
                  {card.label}
                </span>

                <Icon
                  size={16}
                  color={card.color}
                />
              </div>

              <span
                className="text-[28px] font-semibold tracking-tight"
                style={{ color: card.color }}
              >
                {stats ? card.value : "—"}
              </span>

              <span
                className="text-[11px]"
                style={MUTED}
              >
                {card.sub}
              </span>
            </div>
          );
        })}
      </div>

      {/* Risk timeline and execution status */}

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-4">
        <div
          className="rounded-2xl p-5"
          style={PANEL}
        >
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <h2 className="text-sm font-semibold">
              Behavioral Risk Timeline
            </h2>

            <div className="flex gap-3 text-xs">
              <span style={{ color: "#e05c6b" }}>
                ● High ≥60
              </span>
              <span style={{ color: "#e0a35c" }}>
                ● Medium ≥30
              </span>
              <span style={{ color: "#4db8a4" }}>
                ● Low
              </span>
            </div>
          </div>

          {riskBars.length ? (
            <div className="flex items-end gap-2 h-80 overflow-x-auto pb-4">
              {riskBars.map((event) => (
                <div
                  key={event.event_id}
                  className="flex flex-col items-center gap-2 shrink-0"
                  style={{ minWidth: 46 }}
                  title={`${event.tool_name} | ${event.status} | Risk ${event.risk_score}`}
                >
                  <span
                    className="text-xs font-mono"
                    style={MUTED}
                  >
                    {event.risk_score}
                  </span>

                  <div
                    className="w-10 rounded-t-sm"
                    style={{
                      height: Math.max(
                        event.risk_score * 2.6,
                        5
                      ),
                      background: riskColor(
                        event.risk_score
                      ),
                      transition: "height 0.4s",
                    }}
                  />

                  <span
                    className="text-[9px] font-mono"
                    style={MUTED}
                  >
                    {formatTime(event.timestamp)}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div
              className="h-64 flex items-center justify-center text-xs"
              style={MUTED}
            >
              No MCP events available.
            </div>
          )}
        </div>

        <div
          className="rounded-2xl p-5 flex flex-col gap-4"
          style={PANEL}
        >
          <h2 className="text-sm font-semibold">
            Tool Execution Status
          </h2>

          {statusRows.map((row) => {
            const Icon = row.icon;

            return (
              <div
                key={row.label}
                className="rounded-xl p-4 flex items-center justify-between"
                style={{
                  background: "var(--color-elevated)",
                  border: "1px solid var(--color-border-subtle)",
                }}
              >
                <div className="flex items-center gap-3">
                  <Icon
                    size={20}
                    color={row.color}
                  />

                  <div>
                    <p className="text-sm">
                      {row.label}
                    </p>

                    <p
                      className="text-[11px]"
                      style={MUTED}
                    >
                      {row.sub}
                    </p>
                  </div>
                </div>

                <span
                  className="text-lg font-semibold"
                  style={{ color: row.color }}
                >
                  {stats ? row.count : "—"}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Severity distribution and current risk reasons */}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div
          className="rounded-2xl p-5"
          style={PANEL}
        >
          <h2 className="text-sm font-semibold mb-1">
            Risk Severity Distribution
          </h2>

          <p className="text-xs" style={MUTED}>
            Last {events.length} recorded events
          </p>

          <div className="flex flex-wrap items-center gap-6 mt-4">
            <svg
              width="210"
              height="210"
              viewBox="0 0 220 220"
            >
              <circle
                cx="110"
                cy="110"
                r="75"
                stroke="var(--color-border-subtle)"
                strokeWidth="32"
                fill="none"
              />

              {severityData.map((item) => {
                const pct = events.length
                  ? item.events.length /
                    events.length * 100
                  : 0;

                const offset = donutOffset;
                donutOffset += pct;

                return (
                  <circle
                    key={item.label}
                    cx="110"
                    cy="110"
                    r="75"
                    pathLength="100"
                    stroke={item.color}
                    strokeWidth="32"
                    fill="none"
                    strokeDasharray={`${pct} ${100 - pct}`}
                    strokeDashoffset={-offset}
                    transform="rotate(-90 110 110)"
                    style={{
                      cursor: "pointer",
                      opacity:
                        selectedSeverity &&
                        selectedSeverity !== item.label
                          ? 0.25
                          : 1,
                    }}
                    onClick={() =>
                      setSelectedSeverity(
                        selectedSeverity === item.label
                          ? null
                          : item.label
                      )
                    }
                  />
                );
              })}

              <text
                x="110"
                y="107"
                textAnchor="middle"
                fill="currentColor"
                fontSize="30"
                fontWeight="600"
              >
                {events.length}
              </text>

              <text
                x="110"
                y="129"
                textAnchor="middle"
                fill="var(--color-text-muted)"
                fontSize="12"
              >
                MCP events
              </text>
            </svg>

            <div className="flex-1 space-y-3">
              {severityData.map((item) => {
                const pct = events.length
                  ? Math.round(
                      item.events.length /
                      events.length * 100
                    )
                  : 0;

                return (
                  <button
                    key={item.label}
                    onClick={() =>
                      setSelectedSeverity(
                        selectedSeverity === item.label
                          ? null
                          : item.label
                      )
                    }
                    className="block w-full text-left rounded-xl p-3"
                    style={{
                      background:
                        selectedSeverity === item.label
                          ? "var(--color-elevated)"
                          : "transparent",
                      border: `1px solid ${item.color}33`,
                    }}
                  >
                    <div className="flex justify-between text-sm">
                      <span style={{ color: item.color }}>
                        {item.label}
                      </span>
                      <span>
                        {item.events.length} ({pct}%)
                      </span>
                    </div>

                    <div
                      className="h-1.5 rounded-full mt-2"
                      style={{
                        background: "var(--color-border-subtle)",
                      }}
                    >
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${pct}%`,
                          background: item.color,
                        }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {selectedSeverity && (
            <p className="text-xs mt-3" style={MUTED}>
              Activity table filtered to {selectedSeverity.toLowerCase()} risk.
            </p>
          )}
        </div>

        <div
          className="rounded-2xl p-5"
          style={PANEL}
        >
          <h2 className="text-sm font-semibold">
            Guardian Behavioral Analysis
          </h2>

          <p className="text-xs mt-1" style={MUTED}>
            Rolling 60-second analysis window
          </p>

          <div className="text-center py-5">
            <div
              className="text-5xl font-semibold"
              style={{ color: riskColor(currentRisk) }}
            >
              {risk ? currentRisk : "—"}
              <span className="text-lg">/100</span>
            </div>

            <p
              className="mt-2 text-sm"
              style={{ color: riskColor(currentRisk) }}
            >
              {risk?.risk_level ?? "UNKNOWN"} RISK
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 text-sm">
            {[
              ["Requests / 60s", risk?.features.total_requests],
              ["Failed requests", risk?.features.failed_requests],
              ["Blocked requests", risk?.features.blocked_requests],
              ["Write operations", risk?.features.write_requests],
              ["Distinct tools", risk?.features.unique_tools],
              [
                "Failure rate",
                risk
                  ? `${Math.round(risk.features.failure_rate * 100)}%`
                  : undefined,
              ],
            ].map(([label, value]) => (
              <div
                key={label}
                className="rounded-lg p-3"
                style={{
                  background: "var(--color-elevated)",
                }}
              >
                <p className="text-xs" style={MUTED}>
                  {label}
                </p>

                <p className="font-semibold mt-1">
                  {value ?? "—"}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-4">
            <h3 className="text-xs font-semibold mb-2">
              Active Detection Rules
            </h3>

            {risk?.reasons.length ? (
              risk.reasons.map((reason) => (
                <div
                  key={reason}
                  className="rounded-lg p-3 mb-2 text-xs flex items-center gap-2"
                  style={{
                    color: "#e0a35c",
                    background: "#e0a35c12",
                  }}
                >
                  <TriangleAlert size={15} />
                  {reason}
                </div>
              ))
            ) : (
              <p
                className="text-xs"
                style={{
                  color: risk ? "#4db8a4" : undefined,
                }}
              >
                {risk
                  ? "No active behavioral alerts."
                  : "Waiting for risk data."}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Live MCP event table */}

      <div
        className="rounded-2xl p-5"
        style={PANEL}
      >
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-sm font-semibold">
            Recent MCP Activity
          </h2>

          <button
            className="text-xs"
            style={{ color: "#a78bfa" }}
            onClick={() => setSelectedSeverity(null)}
          >
            Show all
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead style={MUTED}>
              <tr className="text-xs">
                {[
                  "Timestamp",
                  "Tool",
                  "Action",
                  "Status",
                  "Risk",
                  "Duration",
                ].map((label) => (
                  <th
                    key={label}
                    className="px-3 py-3"
                  >
                    {label}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {events
                .filter((event) => {
                  if (!selectedSeverity) return true;

                  if (selectedSeverity === "High")
                    return event.risk_score >= 60;

                  if (selectedSeverity === "Medium")
                    return (
                      event.risk_score >= 30 &&
                      event.risk_score < 60
                    );

                  return event.risk_score < 30;
                })
                .slice(0, 20)
                .map((event) => (
                  <tr
                    key={event.event_id}
                    style={{
                      borderTop: "1px solid var(--color-border-subtle)",
                    }}
                  >
                    <td className="px-3 py-3 text-xs">
                      {formatTime(event.timestamp)}
                    </td>

                    <td className="px-3 py-3 font-mono text-xs">
                      {event.tool_name}
                    </td>

                    <td className="px-3 py-3 text-xs uppercase">
                      {event.action_type}
                    </td>

                    <td className="px-3 py-3">
                      <span
                        className="text-[11px] px-2 py-1 rounded-md uppercase"
                        style={{
                          color: statusColor(event.status),
                          background: `${statusColor(event.status)}18`,
                        }}
                      >
                        {event.status}
                      </span>
                    </td>

                    <td
                      className="px-3 py-3 font-semibold"
                      style={{
                        color: riskColor(event.risk_score),
                      }}
                    >
                      {event.risk_score}/100
                    </td>

                    <td
                      className="px-3 py-3 text-xs"
                      style={MUTED}
                    >
                      {event.execution_time_ms} ms
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>

          {!events.length && (
            <p
              className="text-center py-8 text-xs"
              style={MUTED}
            >
              Execute an MCP tool to generate activity.
            </p>
          )}
        </div>
      </div>

      <p
        className="text-[11px] text-center"
        style={MUTED}
      >
        Nexus MCP Guardian — UEBA-inspired rule-based
        monitoring · Automatic refresh every 2 seconds
      </p>
    </div>
  );
};

export default Main;
