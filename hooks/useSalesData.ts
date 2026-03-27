// ============================================================
// hooks/useSalesData.ts
// Hook principal — orquestra carregamento, filtros e cálculos
// ============================================================

"use client";

import { useState, useEffect, useMemo } from "react";
import { getSalesData } from "@/lib/csvParser";
import {
  filterRecords,
  calcCompanyKPIs,
  calcVendedoresKPIs,
  calcDailyPoints,
  calcVendedorChartData,
  calcUFChartData,
  calcProdutosChartData,
  generateInsights,
  getUniqueVendedores,
  getUniqueUFs,
} from "@/lib/kpis";
import type {
  SaleRecord,
  DashboardFilters,
  CompanyKPIs,
  VendedorKPIs,
  DailyPoint,
  VendedorChartData,
  UFChartData,
  ProdutoChartData,
  Insight,
  DataLoadState,
} from "@/types";

interface UseSalesDataReturn {
  // Estado do carregamento
  loadState: DataLoadState;
  error: string | null;
  lastUpdated: Date | null;

  // Filtros
  filters: DashboardFilters;
  setFilters: (filters: Partial<DashboardFilters>) => void;

  // Opções para filtros
  availableVendedores: string[];
  availableUFs: string[];

  // Dados calculados
  companyKPIs: CompanyKPIs | null;
  vendedoresKPIs: VendedorKPIs[];
  dailyPoints: DailyPoint[];
  vendedorChartData: VendedorChartData[];
  ufChartData: UFChartData[];
  produtosChartData: ProdutoChartData[];
  insights: Insight[];
  filteredRecords: SaleRecord[];

  // Ações
  refresh: () => void;
}

export function useSalesData(): UseSalesDataReturn {
  const today = new Date();

  const [allRecords, setAllRecords] = useState<SaleRecord[]>([]);
  const [loadState, setLoadState] = useState<DataLoadState>("idle");
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const [filters, setFiltersState] = useState<DashboardFilters>({
    month: today.getMonth(),
    year: today.getFullYear(),
    vendedor: "",
    uf: "",
    search: "",
  });

  const setFilters = (partial: Partial<DashboardFilters>) => {
    setFiltersState((prev) => ({ ...prev, ...partial }));
  };

  // Busca os dados ao montar o componente
  const fetchData = async () => {
    setLoadState("loading");
    setError(null);
    try {
      const data = await getSalesData();
      setAllRecords(data);
      setLoadState("success");
      setLastUpdated(new Date());
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Erro desconhecido ao carregar dados.";
      setError(msg);
      setLoadState("error");
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Opções disponíveis para os filtros (mês selecionado)
  const recordsNoMes = useMemo(
    () =>
      allRecords.filter(
        (r) =>
          r.dataEmissao.getMonth() === filters.month &&
          r.dataEmissao.getFullYear() === filters.year
      ),
    [allRecords, filters.month, filters.year]
  );

  const availableVendedores = useMemo(
    () => getUniqueVendedores(recordsNoMes),
    [recordsNoMes]
  );

  const availableUFs = useMemo(
    () => getUniqueUFs(recordsNoMes),
    [recordsNoMes]
  );

  // Registros filtrados com todos os filtros ativos
  const filteredRecords = useMemo(
    () => filterRecords(allRecords, filters),
    [allRecords, filters]
  );

  // KPIs e gráficos — recalculados quando filtros ou dados mudam
  const companyKPIs = useMemo(
    () =>
      filteredRecords.length > 0
        ? calcCompanyKPIs(filteredRecords, filters.month, filters.year)
        : null,
    [filteredRecords, filters.month, filters.year]
  );

  const vendedoresKPIs = useMemo(
    () => calcVendedoresKPIs(recordsNoMes, filters.month, filters.year),
    [recordsNoMes, filters.month, filters.year]
  );

  const dailyPoints = useMemo(
    () => calcDailyPoints(recordsNoMes, filters.month, filters.year),
    [recordsNoMes, filters.month, filters.year]
  );

  const vendedorChartData = useMemo(
    () => calcVendedorChartData(vendedoresKPIs),
    [vendedoresKPIs]
  );

  const ufChartData = useMemo(
    () => calcUFChartData(filteredRecords),
    [filteredRecords]
  );

  const produtosChartData = useMemo(
    () => calcProdutosChartData(filteredRecords),
    [filteredRecords]
  );

  const insights = useMemo(() => {
    if (!companyKPIs) return [];
    return generateInsights(
      companyKPIs,
      vendedoresKPIs,
      ufChartData,
      produtosChartData
    );
  }, [companyKPIs, vendedoresKPIs, ufChartData, produtosChartData]);

  return {
    loadState,
    error,
    lastUpdated,
    filters,
    setFilters,
    availableVendedores,
    availableUFs,
    companyKPIs,
    vendedoresKPIs,
    dailyPoints,
    vendedorChartData,
    ufChartData,
    produtosChartData,
    insights,
    filteredRecords,
    refresh: fetchData,
  };
}
