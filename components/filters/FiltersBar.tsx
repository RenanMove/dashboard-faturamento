"use client";

import { format, subMonths, addMonths } from "date-fns";
import { ptBR } from "date-fns/locale";
import type { DashboardFilters } from "@/types";

interface FiltersBarProps {
  filters: DashboardFilters;
  onFiltersChange: (f: Partial<DashboardFilters>) => void;
  availableVendedores: string[];
  availableUFs: string[];
}

const selectStyle: React.CSSProperties = {
  background: "var(--color-surface)",
  border: "1px solid var(--color-border)",
  color: "var(--color-text)",
  borderRadius: "8px",
  padding: "6px 10px",
  fontSize: "13px",
  outline: "none",
  cursor: "pointer",
};

export default function FiltersBar({
  filters,
  onFiltersChange,
  availableVendedores,
  availableUFs,
}: FiltersBarProps) {
  const currentDate = new Date(filters.year, filters.month, 1);

  const goPrev = () => {
    const prev = subMonths(currentDate, 1);
    onFiltersChange({ month: prev.getMonth(), year: prev.getFullYear() });
  };

  const goNext = () => {
    const next = addMonths(currentDate, 1);
    onFiltersChange({ month: next.getMonth(), year: next.getFullYear() });
  };

  const monthLabel = format(currentDate, "MMMM yyyy", { locale: ptBR });

  return (
    <div
      className="card flex flex-wrap items-center gap-3"
      style={{ padding: "12px 16px" }}
    >
      {/* Navegação de mês */}
      <div className="flex items-center gap-1">
        <button
          onClick={goPrev}
          style={selectStyle}
          className="px-2 hover:opacity-80 transition-opacity"
        >
          ‹
        </button>
        <span
          className="px-3 py-1.5 rounded-lg text-sm font-medium capitalize"
          style={{
            background: "var(--color-surface-2)",
            border: "1px solid var(--color-border)",
            minWidth: "130px",
            textAlign: "center",
          }}
        >
          {monthLabel}
        </span>
        <button
          onClick={goNext}
          style={selectStyle}
          className="px-2 hover:opacity-80 transition-opacity"
        >
          ›
        </button>
      </div>

      {/* Vendedor */}
      <select
        value={filters.vendedor}
        onChange={(e) => onFiltersChange({ vendedor: e.target.value })}
        style={selectStyle}
      >
        <option value="">Todos os vendedores</option>
        {availableVendedores.map((v) => (
          <option key={v} value={v}>
            {v}
          </option>
        ))}
      </select>

      {/* UF */}
      <select
        value={filters.uf}
        onChange={(e) => onFiltersChange({ uf: e.target.value })}
        style={selectStyle}
      >
        <option value="">Todas as UFs</option>
        {availableUFs.map((uf) => (
          <option key={uf} value={uf}>
            {uf}
          </option>
        ))}
      </select>

      {/* Busca */}
      <input
        type="text"
        placeholder="Buscar produto ou cliente…"
        value={filters.search}
        onChange={(e) => onFiltersChange({ search: e.target.value })}
        style={{
          ...selectStyle,
          minWidth: "200px",
          flex: 1,
          maxWidth: "300px",
        }}
      />

      {/* Limpar filtros */}
      {(filters.vendedor || filters.uf || filters.search) && (
        <button
          onClick={() =>
            onFiltersChange({ vendedor: "", uf: "", search: "" })
          }
          className="text-xs underline text-muted hover:opacity-80"
        >
          Limpar filtros
        </button>
      )}
    </div>
  );
}
