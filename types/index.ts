// ============================================================
// types/index.ts
// Tipos centrais da aplicação de faturamento
// ============================================================

/** Registro bruto vindo do CSV antes de qualquer transformação */
export interface RawCSVRow {
  [key: string]: string;
}

/** Registro de venda normalizado e tipado */
export interface SaleRecord {
  numero: string;
  cliente: string;
  cfop: string;
  dataEmissao: Date;
  uf: string;
  descricao: string;
  codigo: string;
  unidade: string;
  quantidade: number;
  valorUnitario: number;
  vendedor: string;
  frete: number;
  valorTotalLiquido: number;
  situacao: string;
  icms: number;
  pis: number;
  cofins: number;
  ipi: number;
}

/** Filtros ativos no dashboard */
export interface DashboardFilters {
  month: number; // 0-11 (JavaScript Date)
  year: number;
  vendedor: string; // "" = todos
  uf: string; // "" = todas
  search: string; // busca por produto/cliente
}

/** KPIs da empresa */
export interface CompanyKPIs {
  faturamentoAcumulado: number;
  meta: number;
  percentualMeta: number;
  faltaMeta: number;
  projecaoFechamento: number;
  mediaDiaria: number;
  diasCorridos: number;
  diasNoMes: number;
  diasRestantes: number;
  faturamentoDiarioNecessario: number;
  ticketMedio: number;
  totalNotas: number;
}

/** KPIs por vendedor */
export interface VendedorKPIs {
  nome: string;
  faturamento: number;
  meta: number;
  percentualMeta: number;
  faltaMeta: number;
  projecaoFechamento: number;
  mediaDiaria: number;
  status: "green" | "yellow" | "red";
}

/** Ponto de dado para gráfico de linha (faturamento diário acumulado) */
export interface DailyPoint {
  date: string; // "DD/MM"
  acumulado: number;
  diario: number;
}

/** Dado para gráfico de barras por vendedor */
export interface VendedorChartData {
  nome: string;
  faturamento: number;
  meta: number;
}

/** Dado para gráfico por UF */
export interface UFChartData {
  uf: string;
  faturamento: number;
}

/** Dado para gráfico por produto */
export interface ProdutoChartData {
  descricao: string;
  faturamento: number;
}

/** Insight automático gerado pela aplicação */
export interface Insight {
  id: string;
  type: "success" | "warning" | "danger" | "info";
  message: string;
}

/** Configuração de metas (preparado para futura migração ao backend) */
export interface GoalsConfig {
  empresa: number;
  vendedores: Record<string, number>;
}

/** Estado do carregamento de dados */
export type DataLoadState = "idle" | "loading" | "success" | "error";
