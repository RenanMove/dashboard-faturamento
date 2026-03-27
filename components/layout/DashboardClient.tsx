"use client";

import { useSalesData } from "@/hooks/useSalesData";
import Header from "@/components/layout/Header";
import FiltersBar from "@/components/filters/FiltersBar";
import KPIGrid from "@/components/kpis/KPIGrid";
import VendedoresSection from "@/components/kpis/VendedoresSection";
import DailyChart from "@/components/charts/DailyChart";
import VendedoresChart from "@/components/charts/VendedoresChart";
import UFChart from "@/components/charts/UFChart";
import ProdutosChart from "@/components/charts/ProdutosChart";
import InsightsSection from "@/components/insights/InsightsSection";
import SalesTable from "@/components/table/SalesTable";
import { LoadingState, ErrorState } from "@/components/layout/LoadingState";

export default function DashboardClient() {
  const data = useSalesData();

  return (
    <div className="min-h-screen" style={{ background: "var(--color-bg)" }}>
      <Header
        lastUpdated={data.lastUpdated}
        onRefresh={data.refresh}
        loadState={data.loadState}
      />

      <main className="max-w-[1600px] mx-auto px-4 sm:px-6 pb-16">
        {/* Filtros */}
        <div className="py-5">
          <FiltersBar
            filters={data.filters}
            onFiltersChange={data.setFilters}
            availableVendedores={data.availableVendedores}
            availableUFs={data.availableUFs}
          />
        </div>

        {data.loadState === "loading" && <LoadingState />}

        {data.loadState === "error" && (
          <ErrorState message={data.error || "Erro desconhecido."} onRetry={data.refresh} />
        )}

        {data.loadState === "success" && (
          <div className="space-y-6">
            {/* KPIs principais */}
            {data.companyKPIs && (
              <section>
                <KPIGrid kpis={data.companyKPIs} />
              </section>
            )}

            {/* Evolução diária */}
            <section className="card">
              <h2 className="text-sm font-semibold uppercase tracking-widest text-muted mb-4">
                Evolução Diária do Mês
              </h2>
              <DailyChart data={data.dailyPoints} meta={data.companyKPIs?.meta} />
            </section>

            {/* Vendedores */}
            <section>
              <h2 className="text-sm font-semibold uppercase tracking-widest text-muted mb-4">
                Desempenho por Vendedor
              </h2>
              <VendedoresSection vendedores={data.vendedoresKPIs} />
            </section>

            {/* Gráficos secundários — grid 2 colunas */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <section className="card">
                <h2 className="text-sm font-semibold uppercase tracking-widest text-muted mb-4">
                  Meta × Realizado por Vendedor
                </h2>
                <VendedoresChart data={data.vendedorChartData} />
              </section>

              <section className="card">
                <h2 className="text-sm font-semibold uppercase tracking-widest text-muted mb-4">
                  Faturamento por UF
                </h2>
                <UFChart data={data.ufChartData} />
              </section>
            </div>

            {/* Produtos */}
            <section className="card">
              <h2 className="text-sm font-semibold uppercase tracking-widest text-muted mb-4">
                Principais Produtos
              </h2>
              <ProdutosChart data={data.produtosChartData} />
            </section>

            {/* Insights */}
            {data.insights.length > 0 && (
              <section>
                <h2 className="text-sm font-semibold uppercase tracking-widest text-muted mb-4">
                  Insights do Dia
                </h2>
                <InsightsSection insights={data.insights} />
              </section>
            )}

            {/* Tabela detalhada */}
            <section>
              <h2 className="text-sm font-semibold uppercase tracking-widest text-muted mb-4">
                Registros Detalhados
              </h2>
              <SalesTable records={data.filteredRecords} />
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
