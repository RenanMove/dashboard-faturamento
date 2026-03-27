"use client";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from "recharts";
import type { UFChartData } from "@/types";
import { formatBRL } from "@/lib/kpis";

interface UFChartProps {
  data: UFChartData[];
}

function formatYAxis(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(0)}k`;
  return String(value);
}

function CustomTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ value: number }>;
  label?: string;
}) {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div
      style={{
        background: "var(--color-surface)",
        border: "1px solid var(--color-border)",
        borderRadius: "8px",
        padding: "10px 14px",
        fontSize: "12px",
        boxShadow: "0 4px 16px rgba(0,0,0,0.3)",
      }}
    >
      <p style={{ fontWeight: 600, color: "var(--color-text)", marginBottom: "4px" }}>
        {label}
      </p>
      <p style={{ color: "var(--color-brand)" }}>
        {formatBRL(payload[0].value)}
      </p>
    </div>
  );
}

// Paleta de azuis/verdes para as barras de UF
const BAR_COLORS = [
  "var(--color-brand)",
  "#16a34a",
  "#15803d",
  "#059669",
  "#0d9488",
  "#0891b2",
  "#0ea5e9",
  "#3b82f6",
  "#6366f1",
  "#8b5cf6",
];

export default function UFChart({ data }: UFChartProps) {
  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-48 text-muted text-sm">
        Sem dados de UF para este período.
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart
        data={data}
        layout="vertical"
        margin={{ top: 4, right: 60, left: 0, bottom: 0 }}
        barCategoryGap="20%"
      >
        <CartesianGrid
          strokeDasharray="3 3"
          stroke="var(--color-border)"
          horizontal={false}
        />
        <XAxis
          type="number"
          tickFormatter={formatYAxis}
          tick={{ fontSize: 11, fill: "var(--color-text-muted)" }}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          type="category"
          dataKey="uf"
          tick={{ fontSize: 12, fill: "var(--color-text-muted)" }}
          axisLine={false}
          tickLine={false}
          width={32}
        />
        <Tooltip content={<CustomTooltip />} />

        <Bar
          dataKey="faturamento"
          name="Faturamento"
          radius={[0, 4, 4, 0]}
          maxBarSize={28}
          label={{
            position: "right",
            formatter: (v: number) => formatYAxis(v),
            fontSize: 11,
            fill: "var(--color-text-muted)",
          }}
        >
          {data.map((_, index) => (
            <Cell
              key={`uf-${index}`}
              fill={BAR_COLORS[index % BAR_COLORS.length]}
            />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
