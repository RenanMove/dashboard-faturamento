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
import type { ProdutoChartData } from "@/types";
import { formatBRL } from "@/lib/kpis";

interface ProdutosChartProps {
  data: ProdutoChartData[];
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
        maxWidth: "260px",
        boxShadow: "0 4px 16px rgba(0,0,0,0.3)",
      }}
    >
      <p
        style={{
          fontWeight: 600,
          color: "var(--color-text)",
          marginBottom: "4px",
          wordBreak: "break-word",
        }}
      >
        {label}
      </p>
      <p style={{ color: "var(--color-brand)" }}>
        {formatBRL(payload[0].value)}
      </p>
    </div>
  );
}

// Gradiente de verde para azul para os produtos
const PRODUTO_COLORS = [
  "#22c55e",
  "#16a34a",
  "#0d9488",
  "#0891b2",
  "#0ea5e9",
  "#3b82f6",
  "#6366f1",
  "#8b5cf6",
  "#a855f7",
  "#d946ef",
];

export default function ProdutosChart({ data }: ProdutosChartProps) {
  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-48 text-muted text-sm">
        Sem dados de produtos para este período.
      </div>
    );
  }

  // Trunca rótulo do eixo Y para não sobrepor
  const truncate = (str: string, n = 28) =>
    str.length > n ? str.slice(0, n) + "…" : str;

  const chartData = data.map((d) => ({
    ...d,
    label: truncate(d.descricao),
  }));

  return (
    <ResponsiveContainer width="100%" height={Math.max(280, data.length * 36)}>
      <BarChart
        data={chartData}
        layout="vertical"
        margin={{ top: 4, right: 80, left: 8, bottom: 0 }}
        barCategoryGap="18%"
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
          dataKey="label"
          tick={{ fontSize: 11, fill: "var(--color-text-muted)" }}
          axisLine={false}
          tickLine={false}
          width={170}
        />
        <Tooltip
          content={<CustomTooltip />}
          cursor={{ fill: "rgba(255,255,255,0.03)" }}
        />

        <Bar
          dataKey="faturamento"
          name="Faturamento"
          radius={[0, 4, 4, 0]}
          maxBarSize={24}
          label={{
            position: "right",
            formatter: (v: number) => formatYAxis(v),
            fontSize: 11,
            fill: "var(--color-text-muted)",
          }}
        >
          {chartData.map((_, index) => (
            <Cell
              key={`prod-${index}`}
              fill={PRODUTO_COLORS[index % PRODUTO_COLORS.length]}
            />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
