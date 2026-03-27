"use client";

import { useState, useMemo } from "react";
import { format } from "date-fns";
import type { SaleRecord } from "@/types";
import { formatBRL } from "@/lib/kpis";
import { TABLE_PAGE_SIZE } from "@/config/goals";

interface SalesTableProps {
  records: SaleRecord[];
}

type SortKey = keyof Pick<
  SaleRecord,
  "dataEmissao" | "numero" | "cliente" | "vendedor" | "uf" | "descricao" | "quantidade" | "valorTotalLiquido"
>;

type SortDir = "asc" | "desc";

const COLUMNS: { key: SortKey; label: string; align?: "right" }[] = [
  { key: "dataEmissao", label: "Data" },
  { key: "numero", label: "NF" },
  { key: "cliente", label: "Cliente" },
  { key: "vendedor", label: "Vendedor" },
  { key: "uf", label: "UF" },
  { key: "descricao", label: "Produto" },
  { key: "quantidade", label: "Qtd", align: "right" },
  { key: "valorTotalLiquido", label: "Valor Líquido", align: "right" },
];

function SortIcon({ active, dir }: { active: boolean; dir: SortDir }) {
  if (!active) {
    return (
      <span style={{ opacity: 0.3, fontSize: "10px", marginLeft: "4px" }}>↕</span>
    );
  }
  return (
    <span style={{ color: "var(--color-brand)", fontSize: "10px", marginLeft: "4px" }}>
      {dir === "asc" ? "↑" : "↓"}
    </span>
  );
}

export default function SalesTable({ records }: SalesTableProps) {
  const [sortKey, setSortKey] = useState<SortKey>("dataEmissao");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const handleSort = (key: SortKey) => {
    if (key === sortKey) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
    setPage(1);
  };

  // Filtragem local (busca na tabela)
  const filtered = useMemo(() => {
    if (!search.trim()) return records;
    const q = search.toLowerCase();
    return records.filter(
      (r) =>
        r.cliente.toLowerCase().includes(q) ||
        r.vendedor.toLowerCase().includes(q) ||
        r.descricao.toLowerCase().includes(q) ||
        r.numero.toLowerCase().includes(q) ||
        r.uf.toLowerCase().includes(q)
    );
  }, [records, search]);

  // Ordenação
  const sorted = useMemo(() => {
    return [...filtered].sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];

      let cmp = 0;
      if (av instanceof Date && bv instanceof Date) {
        cmp = av.getTime() - bv.getTime();
      } else if (typeof av === "number" && typeof bv === "number") {
        cmp = av - bv;
      } else {
        cmp = String(av).localeCompare(String(bv), "pt-BR");
      }

      return sortDir === "asc" ? cmp : -cmp;
    });
  }, [filtered, sortKey, sortDir]);

  // Paginação
  const totalPages = Math.max(1, Math.ceil(sorted.length / TABLE_PAGE_SIZE));
  const paginated = sorted.slice((page - 1) * TABLE_PAGE_SIZE, page * TABLE_PAGE_SIZE);

  const thStyle: React.CSSProperties = {
    padding: "10px 12px",
    textAlign: "left",
    fontSize: "11px",
    fontWeight: 600,
    letterSpacing: "0.06em",
    textTransform: "uppercase",
    color: "var(--color-text-muted)",
    cursor: "pointer",
    userSelect: "none",
    whiteSpace: "nowrap",
    borderBottom: "1px solid var(--color-border)",
    background: "var(--color-surface)",
  };

  const tdStyle: React.CSSProperties = {
    padding: "9px 12px",
    fontSize: "12.5px",
    borderBottom: "1px solid var(--color-border)",
    color: "var(--color-text)",
    whiteSpace: "nowrap",
  };

  return (
    <div className="card" style={{ padding: 0, overflow: "hidden" }}>
      {/* Barra de pesquisa + contagem */}
      <div
        className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
        style={{ borderBottom: "1px solid var(--color-border)" }}
      >
        <input
          type="text"
          placeholder="Filtrar por cliente, vendedor, produto, NF, UF…"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          style={{
            background: "var(--color-surface-2)",
            border: "1px solid var(--color-border)",
            color: "var(--color-text)",
            borderRadius: "7px",
            padding: "6px 10px",
            fontSize: "12px",
            outline: "none",
            minWidth: "220px",
            flex: 1,
            maxWidth: "360px",
          }}
        />
        <span className="text-xs text-muted">
          {sorted.length.toLocaleString("pt-BR")} registros
          {search && ` (filtrado de ${records.length.toLocaleString("pt-BR")})`}
        </span>
      </div>

      {/* Tabela */}
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr>
              {COLUMNS.map((col) => (
                <th
                  key={col.key}
                  style={{
                    ...thStyle,
                    textAlign: col.align === "right" ? "right" : "left",
                  }}
                  onClick={() => handleSort(col.key)}
                >
                  {col.label}
                  <SortIcon active={sortKey === col.key} dir={sortDir} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {paginated.length === 0 ? (
              <tr>
                <td
                  colSpan={COLUMNS.length}
                  style={{
                    ...tdStyle,
                    textAlign: "center",
                    color: "var(--color-text-muted)",
                    padding: "32px",
                  }}
                >
                  Nenhum registro encontrado.
                </td>
              </tr>
            ) : (
              paginated.map((r, i) => (
                <tr
                  key={`${r.numero}-${i}`}
                  style={{
                    background:
                      i % 2 === 0 ? "transparent" : "rgba(255,255,255,0.015)",
                    transition: "background 0.15s",
                  }}
                  onMouseEnter={(e) => {
                    (e.currentTarget as HTMLTableRowElement).style.background =
                      "rgba(34,197,94,0.05)";
                  }}
                  onMouseLeave={(e) => {
                    (e.currentTarget as HTMLTableRowElement).style.background =
                      i % 2 === 0 ? "transparent" : "rgba(255,255,255,0.015)";
                  }}
                >
                  <td style={tdStyle}>
                    {format(r.dataEmissao, "dd/MM/yyyy")}
                  </td>
                  <td style={{ ...tdStyle, fontFamily: "var(--font-mono, monospace)", fontSize: "11px" }}>
                    {r.numero || "—"}
                  </td>
                  <td
                    style={{
                      ...tdStyle,
                      maxWidth: "180px",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                    title={r.cliente}
                  >
                    {r.cliente || "—"}
                  </td>
                  <td style={tdStyle}>{r.vendedor}</td>
                  <td style={tdStyle}>
                    <span
                      style={{
                        background: "var(--color-surface-2)",
                        borderRadius: "4px",
                        padding: "1px 6px",
                        fontSize: "11px",
                        fontWeight: 600,
                      }}
                    >
                      {r.uf || "—"}
                    </span>
                  </td>
                  <td
                    style={{
                      ...tdStyle,
                      maxWidth: "200px",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                    title={r.descricao}
                  >
                    {r.descricao || "—"}
                  </td>
                  <td style={{ ...tdStyle, textAlign: "right" }}>
                    {r.quantidade.toLocaleString("pt-BR")}
                  </td>
                  <td
                    style={{
                      ...tdStyle,
                      textAlign: "right",
                      fontWeight: 600,
                      color:
                        r.valorTotalLiquido < 0
                          ? "var(--color-danger)"
                          : "var(--color-brand)",
                    }}
                  >
                    {formatBRL(r.valorTotalLiquido)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Paginação */}
      {totalPages > 1 && (
        <div
          className="flex items-center justify-between px-4 py-3 flex-wrap gap-2"
          style={{ borderTop: "1px solid var(--color-border)" }}
        >
          <span className="text-xs text-muted">
            Página {page} de {totalPages}
          </span>
          <div className="flex items-center gap-1">
            <PageBtn
              onClick={() => setPage(1)}
              disabled={page === 1}
              label="«"
            />
            <PageBtn
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              label="‹"
            />
            {/* Botões de página ao redor da atual */}
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              const start = Math.max(1, Math.min(page - 2, totalPages - 4));
              const pg = start + i;
              if (pg > totalPages) return null;
              return (
                <PageBtn
                  key={pg}
                  onClick={() => setPage(pg)}
                  disabled={false}
                  label={String(pg)}
                  active={pg === page}
                />
              );
            })}
            <PageBtn
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              label="›"
            />
            <PageBtn
              onClick={() => setPage(totalPages)}
              disabled={page === totalPages}
              label="»"
            />
          </div>
        </div>
      )}
    </div>
  );
}

function PageBtn({
  onClick,
  disabled,
  label,
  active,
}: {
  onClick: () => void;
  disabled: boolean;
  label: string;
  active?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{
        background: active ? "var(--color-brand)" : "var(--color-surface-2)",
        border: "1px solid var(--color-border)",
        color: active ? "#fff" : "var(--color-text)",
        borderRadius: "6px",
        padding: "4px 9px",
        fontSize: "12px",
        cursor: disabled ? "not-allowed" : "pointer",
        opacity: disabled ? 0.4 : 1,
        fontWeight: active ? 600 : 400,
        transition: "all 0.15s",
        minWidth: "28px",
      }}
    >
      {label}
    </button>
  );
}
