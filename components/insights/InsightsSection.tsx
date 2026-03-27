"use client";

import type { Insight } from "@/types";

interface InsightsSectionProps {
  insights: Insight[];
}

const TYPE_STYLES: Record<
  Insight["type"],
  { bg: string; border: string; icon: string; color: string }
> = {
  success: {
    bg: "rgba(34,197,94,0.08)",
    border: "rgba(34,197,94,0.25)",
    icon: "✅",
    color: "var(--color-brand)",
  },
  warning: {
    bg: "rgba(245,158,11,0.08)",
    border: "rgba(245,158,11,0.25)",
    icon: "⚠️",
    color: "var(--color-warning)",
  },
  danger: {
    bg: "rgba(239,68,68,0.08)",
    border: "rgba(239,68,68,0.25)",
    icon: "🔴",
    color: "var(--color-danger)",
  },
  info: {
    bg: "rgba(59,130,246,0.08)",
    border: "rgba(59,130,246,0.25)",
    icon: "ℹ️",
    color: "var(--color-info)",
  },
};

function InsightCard({ insight }: { insight: Insight }) {
  const styles = TYPE_STYLES[insight.type];

  return (
    <div
      className="animate-fade-up flex items-start gap-3 rounded-xl px-4 py-3"
      style={{
        background: styles.bg,
        border: `1px solid ${styles.border}`,
      }}
    >
      <span className="text-base flex-shrink-0 mt-0.5">{styles.icon}</span>
      <p
        className="text-sm leading-relaxed font-medium"
        style={{ color: "var(--color-text)" }}
      >
        {insight.message}
      </p>
    </div>
  );
}

export default function InsightsSection({ insights }: InsightsSectionProps) {
  if (!insights || insights.length === 0) {
    return null;
  }

  // Ordena por prioridade: danger > warning > success > info
  const order: Record<Insight["type"], number> = {
    danger: 0,
    warning: 1,
    success: 2,
    info: 3,
  };

  const sorted = [...insights].sort((a, b) => order[a.type] - order[b.type]);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {sorted.map((insight) => (
        <InsightCard key={insight.id} insight={insight} />
      ))}
    </div>
  );
}
