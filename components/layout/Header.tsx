"use client";

import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import type { DataLoadState } from "@/types";

interface HeaderProps {
  lastUpdated: Date | null;
  onRefresh: () => void;
  loadState: DataLoadState;
}

export default function Header({ lastUpdated, onRefresh, loadState }: HeaderProps) {
  return (
    <header
      style={{
        background: "var(--color-surface)",
        borderBottom: "1px solid var(--color-border)",
      }}
      className="sticky top-0 z-40"
    >
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-4">
        {/* Logo / Título */}
        <div className="flex items-center gap-3">
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold text-sm"
            style={{ background: "var(--color-brand)" }}
          >
            $
          </div>
          <div>
            <h1 className="font-bold text-base leading-tight">
              Dashboard de Faturamento
            </h1>
            <p className="text-xs text-muted">
              Acompanhamento comercial
            </p>
          </div>
        </div>

        {/* Ações */}
        <div className="flex items-center gap-3">
          {lastUpdated && (
            <span className="text-xs text-muted hidden sm:block">
              Atualizado às{" "}
              {format(lastUpdated, "HH:mm", { locale: ptBR })}
            </span>
          )}

          <button
            onClick={onRefresh}
            disabled={loadState === "loading"}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all"
            style={{
              background: "var(--color-surface-2)",
              border: "1px solid var(--color-border)",
              color: "var(--color-text)",
              opacity: loadState === "loading" ? 0.6 : 1,
              cursor: loadState === "loading" ? "not-allowed" : "pointer",
            }}
          >
            <svg
              width="12"
              height="12"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={loadState === "loading" ? "animate-spin" : ""}
            >
              <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" />
              <path d="M21 3v5h-5" />
            </svg>
            Atualizar
          </button>
        </div>
      </div>
    </header>
  );
}
