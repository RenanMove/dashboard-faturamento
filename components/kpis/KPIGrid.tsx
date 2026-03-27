"use client";

import type { CompanyKPIs } from "@/types";
import { formatBRL, formatPct } from "@/lib/kpis";

interface KPIGridProps {
  kpis: CompanyKPIs;
}

interface KPICardProps {
  label: string;
  value: string;
  sub?: string;
  accent?: "green" | "yellow" | "red" | "blue" | "default";
  large?: boolean;
}

function KPICard({ label, value, sub, accent = "default", large = false }: KPICardProps) {
  const accentColor: Record<string, string> = {
    green: "var(--color-brand)",
    yellow: "var(--color-warning)",
    red: "var(--color-danger)",
    blue: "var(--color-info)",
    default: "var(--color-text-muted)",
  };

  const color = accentColor[accent];

  return (
    <div
      className="card flex flex-col gap-1 animate-fade-up"
      style={{ borderTop: `3px solid ${color}` }}
    >
      <span className="text-xs font-semibold uppercase tracking-widest text-muted">
        {label}
      </span>
      <span
        className="kpi-value"
        style={{ color: accent !== "default" ? color : "var(--color-text)" }}
      >
        {value}
      </span>
      {sub && <span className="text-xs text-muted mt-0.5">{sub}</span>}
    </div>
  );
}

function ProgressBar({ pct }: { pct: number }) {
  const clamped = Math.min(pct, 100);
  const color =
    pct >= 90
      ? "var(--color-brand)"
      : pct >= 60
      ? "var(--color-warning)"
      : "var(--color-danger)";

  return (
    <div className="card animate-fade-up" style={{ borderTop: `3px solid ${color}` }}>
      <span className="text-xs font-semibold uppercase tracking-widest text-muted">
        Meta da Empresa
      </span>
      <div className="flex items-end justify-between mt-1 mb-2">
        <span
          className="kpi-value"
          style={{ color }}
        >
          {formatPct(pct)}
        </span>
        <span className="text-xs text-muted">da meta atingida</span>
      </div>
      <div className="progress-bar">
        <div
          className="progress-fill"
          style={{ width: `${clamped}%`, background: color }}
        />
      </div>
    </div>
  );
}

export default function KPIGrid({ kpis }: KPIGridProps) {
  const metaAccent =
    kpis.percentualMeta >= 90
      ? "green"
      : kpis.percentualMeta >= 60
      ? "yellow"
      : "red";

  const projecaoAccent =
    kpis.projecaoFechamento >= kpis.meta ? "green" : "yellow";

  return (
    <div className="space-y-3">
      {/* Linha 1 — KPIs principais */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3">
        <KPICard
          label="Faturamento do Mês"
          value={formatBRL(kpis.faturamentoAcumulado)}
          sub={`${kpis.totalNotas} notas emitidas`}
          accent="green"
        />
        <KPICard
          label="Meta da Empresa"
          value={formatBRL(kpis.meta)}
          sub="meta mensal"
          accent="blue"
        />
        <KPICard
          label="Falta para a Meta"
          value={formatBRL(kpis.faltaMeta)}
          sub={kpis.faltaMeta === 0 ? "Meta batida! 🎉" : `em ${kpis.diasRestantes} dias restantes`}
          accent={kpis.faltaMeta === 0 ? "green" : metaAccent}
        />
        <KPICard
          label="Projeção de Fechamento"
          value={formatBRL(kpis.projecaoFechamento)}
          sub="no ritmo atual"
          accent={projecaoAccent}
        />
        <KPICard
          label="Média Diária"
          value={formatBRL(kpis.mediaDiaria)}
          sub={`${kpis.diasCorridos} dias corridos`}
          accent="default"
        />
        <KPICard
          label="Necessário / Dia"
          value={kpis.diasRestantes > 0 ? formatBRL(kpis.faturamentoDiarioNecessario) : "—"}
          sub="para bater a meta"
          accent={kpis.faturamentoDiarioNecessario > kpis.mediaDiaria ? "red" : "green"}
        />
      </div>

      {/* Linha 2 — Barra de progresso e ticket médio */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        <div className="sm:col-span-2">
          <ProgressBar pct={kpis.percentualMeta} />
        </div>
        <KPICard
          label="Ticket Médio por Nota"
          value={formatBRL(kpis.ticketMedio)}
          sub={`${kpis.diasNoMes} dias no mês`}
          accent="default"
        />
      </div>
    </div>
  );
}
