// ============================================================
// lib/kpis.ts
// Cálculos de KPIs — separados dos componentes visuais
// ============================================================

import {
  getDaysInMonth,
  getDate,
  isSameDay,
  format,
  eachDayOfInterval,
  startOfMonth,
  endOfMonth,
} from "date-fns";
import type {
  SaleRecord,
  CompanyKPIs,
  VendedorKPIs,
  DailyPoint,
  VendedorChartData,
  UFChartData,
  ProdutoChartData,
  DashboardFilters,
  Insight,
} from "@/types";
import { GOALS, CHART_TOP_N } from "@/config/goals";

// ── Filtro de registros ───────────────────────────────────────────────────────

/**
 * Filtra os registros conforme os filtros ativos do dashboard.
 */
export function filterRecords(
  records: SaleRecord[],
  filters: DashboardFilters
): SaleRecord[] {
  return records.filter((r) => {
    // Filtro de mês/ano
    if (
      r.dataEmissao.getMonth() !== filters.month ||
      r.dataEmissao.getFullYear() !== filters.year
    ) {
      return false;
    }

    // Filtro de vendedor
    if (filters.vendedor && r.vendedor !== filters.vendedor) {
      return false;
    }

    // Filtro de UF
    if (filters.uf && r.uf !== filters.uf) {
      return false;
    }

    // Busca por produto ou cliente
    if (filters.search) {
      const q = filters.search.toLowerCase();
      const match =
        r.descricao.toLowerCase().includes(q) ||
        r.cliente.toLowerCase().includes(q);
      if (!match) return false;
    }

    return true;
  });
}

// ── KPIs da empresa ───────────────────────────────────────────────────────────

/**
 * Calcula os KPIs principais da empresa para o mês filtrado.
 */
export function calcCompanyKPIs(
  records: SaleRecord[],
  month: number,
  year: number
): CompanyKPIs {
  const today = new Date();
  const refDate = new Date(year, month, 1);

  const diasNoMes = getDaysInMonth(refDate);

  // Dias corridos: se for o mês atual, usa o dia de hoje; senão, o mês completo
  const isCurrentMonth =
    today.getMonth() === month && today.getFullYear() === year;
  const diasCorridos = isCurrentMonth ? getDate(today) : diasNoMes;
  const diasRestantes = Math.max(diasNoMes - diasCorridos, 0);

  const faturamentoAcumulado = records.reduce(
    (sum, r) => sum + r.valorTotalLiquido,
    0
  );

  const meta = GOALS.empresa;
  const percentualMeta =
    meta > 0 ? Math.min((faturamentoAcumulado / meta) * 100, 999) : 0;
  const faltaMeta = Math.max(meta - faturamentoAcumulado, 0);

  const mediaDiaria =
    diasCorridos > 0 ? faturamentoAcumulado / diasCorridos : 0;

  const projecaoFechamento = mediaDiaria * diasNoMes;

  const faturamentoDiarioNecessario =
    diasRestantes > 0 ? faltaMeta / diasRestantes : 0;

  const totalNotas = new Set(records.map((r) => r.numero)).size;
  const ticketMedio = totalNotas > 0 ? faturamentoAcumulado / totalNotas : 0;

  return {
    faturamentoAcumulado,
    meta,
    percentualMeta,
    faltaMeta,
    projecaoFechamento,
    mediaDiaria,
    diasCorridos,
    diasNoMes,
    diasRestantes,
    faturamentoDiarioNecessario,
    ticketMedio,
    totalNotas,
  };
}

// ── KPIs por vendedor ─────────────────────────────────────────────────────────

/**
 * Determina o status de ritmo do vendedor.
 */
function calcVendedorStatus(
  faturamento: number,
  meta: number,
  diasCorridos: number,
  diasNoMes: number
): VendedorKPIs["status"] {
  if (meta === 0) return "green";
  const ritmoEsperado = (meta / diasNoMes) * diasCorridos;
  const ratio = faturamento / ritmoEsperado;
  if (ratio >= 0.9) return "green";
  if (ratio >= 0.7) return "yellow";
  return "red";
}

/**
 * Calcula KPIs individuais por vendedor.
 */
export function calcVendedoresKPIs(
  records: SaleRecord[],
  month: number,
  year: number
): VendedorKPIs[] {
  const today = new Date();
  const refDate = new Date(year, month, 1);
  const diasNoMes = getDaysInMonth(refDate);
  const isCurrentMonth =
    today.getMonth() === month && today.getFullYear() === year;
  const diasCorridos = isCurrentMonth ? getDate(today) : diasNoMes;

  // Agrupa faturamento por vendedor
  const faturamentoPorVendedor = new Map<string, number>();
  for (const r of records) {
    faturamentoPorVendedor.set(
      r.vendedor,
      (faturamentoPorVendedor.get(r.vendedor) || 0) + r.valorTotalLiquido
    );
  }

  // Garante que vendedores com meta mas sem faturamento apareçam
  for (const nome of Object.keys(GOALS.vendedores)) {
    if (!faturamentoPorVendedor.has(nome)) {
      faturamentoPorVendedor.set(nome, 0);
    }
  }

  const result: VendedorKPIs[] = [];
  for (const [nome, faturamento] of Array.from(faturamentoPorVendedor.entries())) {
    if (nome === "Sem Vendedor") continue;

    // Busca meta case-insensitive
    const metaKey = Object.keys(GOALS.vendedores).find(
      (k) => k.toLowerCase() === nome.toLowerCase()
    );
    const meta = metaKey ? GOALS.vendedores[metaKey] : 0;

    const percentualMeta =
      meta > 0 ? Math.min((faturamento / meta) * 100, 999) : 0;
    const faltaMeta = Math.max(meta - faturamento, 0);
    const mediaDiaria = diasCorridos > 0 ? faturamento / diasCorridos : 0;
    const projecaoFechamento = mediaDiaria * diasNoMes;
    const status = calcVendedorStatus(faturamento, meta, diasCorridos, diasNoMes);

    result.push({
      nome,
      faturamento,
      meta,
      percentualMeta,
      faltaMeta,
      projecaoFechamento,
      mediaDiaria,
      status,
    });
  }

  return result.sort((a, b) => b.faturamento - a.faturamento);
}

// ── Dados para gráficos ───────────────────────────────────────────────────────

/**
 * Gera pontos para o gráfico de linha de faturamento acumulado diário.
 */
export function calcDailyPoints(
  records: SaleRecord[],
  month: number,
  year: number
): DailyPoint[] {
  const startDate = startOfMonth(new Date(year, month, 1));
  const today = new Date();
  const isCurrentMonth =
    today.getMonth() === month && today.getFullYear() === year;
  const endDate = isCurrentMonth
    ? new Date(year, month, getDate(today))
    : endOfMonth(startDate);

  const days = eachDayOfInterval({ start: startDate, end: endDate });

  // Agrupa faturamento por dia
  const faturamentoPorDia = new Map<string, number>();
  for (const r of records) {
    const key = format(r.dataEmissao, "yyyy-MM-dd");
    faturamentoPorDia.set(
      key,
      (faturamentoPorDia.get(key) || 0) + r.valorTotalLiquido
    );
  }

  let acumulado = 0;
  return days.map((day) => {
    const key = format(day, "yyyy-MM-dd");
    const diario = faturamentoPorDia.get(key) || 0;
    acumulado += diario;
    return {
      date: format(day, "dd/MM"),
      acumulado,
      diario,
    };
  });
}

/**
 * Dados para gráfico de barras por vendedor (realizado vs meta).
 */
export function calcVendedorChartData(
  vendedoresKPIs: VendedorKPIs[]
): VendedorChartData[] {
  return vendedoresKPIs
    .filter((v) => v.faturamento > 0 || v.meta > 0)
    .map((v) => ({
      nome: v.nome.split(" ")[0], // Apenas o primeiro nome no gráfico
      faturamento: v.faturamento,
      meta: v.meta,
    }));
}

/**
 * Dados para gráfico por UF (top N).
 */
export function calcUFChartData(records: SaleRecord[]): UFChartData[] {
  const map = new Map<string, number>();
  for (const r of records) {
    if (!r.uf) continue;
    map.set(r.uf, (map.get(r.uf) || 0) + r.valorTotalLiquido);
  }
  return Array.from(map.entries())
    .map(([uf, faturamento]) => ({ uf, faturamento }))
    .sort((a, b) => b.faturamento - a.faturamento)
    .slice(0, CHART_TOP_N);
}

/**
 * Dados para gráfico dos principais produtos (top N).
 */
export function calcProdutosChartData(records: SaleRecord[]): ProdutoChartData[] {
  const map = new Map<string, number>();
  for (const r of records) {
    if (!r.descricao) continue;
    // Trunca descrição longa para o gráfico
    const desc =
      r.descricao.length > 40 ? r.descricao.slice(0, 40) + "…" : r.descricao;
    map.set(desc, (map.get(desc) || 0) + r.valorTotalLiquido);
  }
  return Array.from(map.entries())
    .map(([descricao, faturamento]) => ({ descricao, faturamento }))
    .sort((a, b) => b.faturamento - a.faturamento)
    .slice(0, CHART_TOP_N);
}

// ── Insights automáticos ──────────────────────────────────────────────────────

/**
 * Gera insights automáticos com base nos KPIs calculados.
 */
export function generateInsights(
  companyKPIs: CompanyKPIs,
  vendedoresKPIs: VendedorKPIs[],
  ufData: UFChartData[],
  produtosData: ProdutoChartData[]
): Insight[] {
  const insights: Insight[] = [];
  const fmt = (v: number) =>
    v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  const pct = companyKPIs.percentualMeta.toFixed(1);

  // Meta geral
  if (companyKPIs.percentualMeta >= 100) {
    insights.push({
      id: "meta-batida",
      type: "success",
      message: `🎉 A empresa bateu a meta mensal! Faturamento: ${fmt(companyKPIs.faturamentoAcumulado)}.`,
    });
  } else {
    insights.push({
      id: "meta-pct",
      type: companyKPIs.percentualMeta >= 70 ? "info" : "warning",
      message: `A empresa atingiu ${pct}% da meta mensal.`,
    });
    insights.push({
      id: "meta-falta",
      type: "info",
      message: `Faltam ${fmt(companyKPIs.faltaMeta)} para bater a meta da empresa.`,
    });
  }

  // Projeção
  const projType =
    companyKPIs.projecaoFechamento >= companyKPIs.meta ? "success" : "warning";
  insights.push({
    id: "projecao",
    type: projType,
    message: `No ritmo atual, a projeção de fechamento é ${fmt(companyKPIs.projecaoFechamento)}.`,
  });

  // Faturamento diário necessário
  if (companyKPIs.diasRestantes > 0 && companyKPIs.faltaMeta > 0) {
    insights.push({
      id: "diario-necessario",
      type: "info",
      message: `A empresa precisa faturar ${fmt(companyKPIs.faturamentoDiarioNecessario)} por dia até o fim do mês para atingir a meta.`,
    });
  }

  // Líder de faturamento
  if (vendedoresKPIs.length > 0) {
    const lider = vendedoresKPIs[0];
    insights.push({
      id: "lider",
      type: "success",
      message: `${lider.nome} lidera o mês com ${fmt(lider.faturamento)} em faturamento.`,
    });

    // Vendedores abaixo do ritmo
    const abaixo = vendedoresKPIs.filter(
      (v) => v.status === "red" && v.meta > 0
    );
    for (const v of abaixo) {
      insights.push({
        id: `abaixo-${v.nome}`,
        type: "danger",
        message: `${v.nome} está abaixo do ritmo necessário para bater a meta individual.`,
      });
    }
  }

  // UF destaque
  if (ufData.length > 0) {
    insights.push({
      id: "uf-top",
      type: "info",
      message: `${ufData[0].uf} é a UF com maior faturamento no mês (${fmt(ufData[0].faturamento)}).`,
    });
  }

  // Produto destaque
  if (produtosData.length > 0) {
    insights.push({
      id: "produto-top",
      type: "info",
      message: `O produto mais faturado é "${produtosData[0].descricao}" com ${fmt(produtosData[0].faturamento)}.`,
    });
  }

  return insights;
}

// ── Utilitários ───────────────────────────────────────────────────────────────

/** Lista de vendedores únicos nos registros (para filtros) */
export function getUniqueVendedores(records: SaleRecord[]): string[] {
  const set = new Set<string>();
  for (const r of records) {
    if (r.vendedor && r.vendedor !== "Sem Vendedor") set.add(r.vendedor);
  }
  return Array.from(set).sort();
}

/** Lista de UFs únicas nos registros (para filtros) */
export function getUniqueUFs(records: SaleRecord[]): string[] {
  const set = new Set<string>();
  for (const r of records) {
    if (r.uf) set.add(r.uf);
  }
  return Array.from(set).sort();
}

/** Formata valor em BRL */
export function formatBRL(value: number): string {
  return value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 2,
  });
}

/** Formata percentual */
export function formatPct(value: number): string {
  return value.toFixed(1) + "%";
}
