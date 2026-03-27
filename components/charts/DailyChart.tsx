"use client";

import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
} from "recharts";
import type { DailyPoint } from "@/types";
import { formatBRL } from "@/lib/kpis";

interface DailyChartProps {
  data: DailyPoint[];
  meta?: number;
}

/* Formata o eixo Y em abreviação (ex.: 250k, 1.2M) */
function formatYAxis(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(0)}k`;
  return String(value);
}

/* Tooltip customizado */
function CustomTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ name: string; value: number; color: string }>;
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
      <p
        style={{
          fontWeight: 600,
          marginBottom: "6px",
          color: "var(--color-text)",
        }}
      >
        {label}
      </p>
      {payload.map((entry) => (
        <p key={entry.name} style={{ color: entry.color, marginBottom: "2px" }}>
          {entry.name}: {formatBRL(entry.value)}
        </p>
      ))}
    </div>
  );
}

export default function DailyChart({ data, meta }: DailyChartProps) {
  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-48 text-muted text-sm">
        Sem dados para este período.
      </div>
    );
  }

  /* Linha de meta proporcional (pro-rata por dia) */
  const diasNoMes = 30; // aproximado para a linha de referência
  const metaProRata =
    meta && data.length > 0
      ? data.map((d, i) => ({
          ...d,
          metaDia: (meta / diasNoMes) * (i + 1),
        }))
      : data;

  return (
    <ResponsiveContainer width="100%" height={300}>
      <ComposedChart
        data={meta ? metaProRata : data}
        margin={{ top: 4, right: 16, left: 0, bottom: 0 }}
      >
        <CartesianGrid
          strokeDasharray="3 3"
          stroke="var(--color-border)"
          vertical={false}
        />
        <XAxis
          dataKey="date"
          tick={{ fontSize: 11, fill: "var(--color-text-muted)" }}
          axisLine={false}
          tickLine={false}
          interval={data.length > 20 ? Math.floor(data.length / 10) : 0}
        />
        <YAxis
          tickFormatter={formatYAxis}
          tick={{ fontSize: 11, fill: "var(--color-text-muted)" }}
          axisLine={false}
          tickLine={false}
          width={52}
        />
        <Tooltip content={<CustomTooltip />} />
        <Legend
          wrapperStyle={{ fontSize: "12px", paddingTop: "12px" }}
        />

        {/* Barras de faturamento diário */}
        <Bar
          dataKey="diario"
          name="Faturamento do dia"
          fill="rgba(34,197,94,0.18)"
          radius={[3, 3, 0, 0]}
          maxBarSize={32}
        />

        {/* Linha de acumulado */}
        <Line
          type="monotone"
          dataKey="acumulado"
          name="Acumulado"
          stroke="var(--color-brand)"
          strokeWidth={2.5}
          dot={false}
          activeDot={{ r: 5, fill: "var(--color-brand)" }}
        />

        {/* Linha de meta pro-rata */}
        {meta && (
          <Line
            type="monotone"
            dataKey="metaDia"
            name="Meta (pro-rata)"
            stroke="var(--color-warning)"
            strokeWidth={1.5}
            strokeDasharray="6 4"
            dot={false}
          />
        )}

        {/* Linha horizontal da meta total */}
        {meta && (
          <ReferenceLine
            y={meta}
            stroke="var(--color-warning)"
            strokeDasharray="4 4"
            strokeOpacity={0.5}
            label={{
              value: "Meta",
              position: "insideTopRight",
              fontSize: 10,
              fill: "var(--color-warning)",
            }}
          />
        )}
      </ComposedChart>
    </ResponsiveContainer>
  );
}
