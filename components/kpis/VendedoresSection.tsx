"use client";

import type { VendedorKPIs } from "@/types";
import { formatBRL, formatPct } from "@/lib/kpis";

interface VendedoresSectionProps {
  vendedores: VendedorKPIs[];
}

interface VendedorCardProps {
  v: VendedorKPIs;
}

const STATUS_LABEL: Record<VendedorKPIs["status"], string> = {
  green: "No ritmo",
  yellow: "Atenção",
  red: "Abaixo do ritmo",
};

const STATUS_COLOR: Record<VendedorKPIs["status"], string> = {
  green: "var(--color-brand)",
  yellow: "var(--color-warning)",
  red: "var(--color-danger)",
};

const STATUS_BG: Record<VendedorKPIs["status"], string> = {
  green: "rgba(34,197,94,0.10)",
  yellow: "rgba(245,158,11,0.10)",
  red: "rgba(239,68,68,0.10)",
};

function VendedorCard({ v }: VendedorCardProps) {
  const color = STATUS_COLOR[v.status];
  const bg = STATUS_BG[v.status];
  const clamped = Math.min(v.percentualMeta, 100);

  const initials = v.nome
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div
      className="card animate-fade-up flex flex-col gap-3"
      style={{ borderTop: `3px solid ${color}` }}
    >
      {/* Cabeçalho do card */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {/* Avatar inicial */}
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0"
            style={{ background: bg, color }}
          >
            {initials}
          </div>
          <span className="font-semibold text-sm leading-tight">{v.nome}</span>
        </div>

        {/* Badge de status */}
        <span
          className="text-xs font-semibold px-2 py-0.5 rounded-full flex-shrink-0"
          style={{ background: bg, color }}
        >
          {STATUS_LABEL[v.status]}
        </span>
      </div>

      {/* Faturamento principal */}
      <div>
        <span
          className="block font-bold leading-none"
          style={{
            fontSize: "clamp(1.2rem, 2.5vw, 1.7rem)",
            letterSpacing: "-0.02em",
            color,
          }}
        >
          {formatBRL(v.faturamento)}
        </span>
        {v.meta > 0 && (
          <span className="text-xs text-muted mt-0.5 block">
            meta: {formatBRL(v.meta)}
          </span>
        )}
      </div>

      {/* Barra de progresso */}
      {v.meta > 0 && (
        <div>
          <div className="flex justify-between text-xs text-muted mb-1">
            <span>{formatPct(v.percentualMeta)} atingido</span>
            <span>falta {formatBRL(v.faltaMeta)}</span>
          </div>
          <div className="progress-bar">
            <div
              className="progress-fill"
              style={{ width: `${clamped}%`, background: color }}
            />
          </div>
        </div>
      )}

      {/* Linha de estatísticas */}
      <div
        className="grid grid-cols-2 gap-2 pt-2"
        style={{ borderTop: "1px solid var(--color-border)" }}
      >
        <div>
          <span className="text-xs text-muted block">Projeção</span>
          <span className="text-sm font-semibold">
            {formatBRL(v.projecaoFechamento)}
          </span>
        </div>
        <div>
          <span className="text-xs text-muted block">Média/dia</span>
          <span className="text-sm font-semibold">
            {formatBRL(v.mediaDiaria)}
          </span>
        </div>
      </div>
    </div>
  );
}

export default function VendedoresSection({ vendedores }: VendedoresSectionProps) {
  if (vendedores.length === 0) {
    return (
      <div
        className="card text-center py-10 text-muted text-sm"
      >
        Nenhum dado de vendedor encontrado para este período.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
      {vendedores.map((v) => (
        <VendedorCard key={v.nome} v={v} />
      ))}
    </div>
  );
}
