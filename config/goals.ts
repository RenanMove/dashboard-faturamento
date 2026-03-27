// ============================================================
// config/goals.ts
// Metas da empresa — centralizadas para fácil migração futura
//
// COMO TROCAR AS METAS:
//   Edite os valores abaixo. No futuro, esta configuração
//   será lida de um banco de dados via API.
// ============================================================

import type { GoalsConfig } from "@/types";

/**
 * Metas mensais da empresa e por vendedor.
 *
 * Para adicionar um vendedor, basta incluir uma nova linha
 * no objeto `vendedores` com o nome exatamente como aparece
 * na planilha (a comparação é case-insensitive internamente).
 */
export const GOALS: GoalsConfig = {
  // Meta total da empresa no mês
  empresa: 283668.94,

  // Metas individuais por vendedor
  vendedores: {
  "Danielle Gusmão": 111883.34,
  "Letícia Cani Quintino": 20000,
  "Aline Kolombesky": 119149.35,
  "Felipe Chiarelli": 32656.25,
    // Adicione outros vendedores aqui
  },
};

// ============================================================
// config/app.ts
// Configurações gerais da aplicação
// ============================================================

/**
 * URL do CSV do Google Sheets.
 * Lida da variável de ambiente NEXT_PUBLIC_SALES_CSV_URL.
 *
 * Para trocar a planilha:
 *   1. Abra o Google Sheets
 *   2. Arquivo → Compartilhar → Publicar na web → CSV
 *   3. Copie o link e cole no .env.local
 */
export const SALES_CSV_URL =
  process.env.NEXT_PUBLIC_SALES_CSV_URL ||
  "https://docs.google.com/spreadsheets/d/1en29f_9p3ceOUUh5EF1VJWz_qmxREO4c/export?format=csv&gid=0";

/** Número máximo de linhas na tabela detalhada */
export const TABLE_PAGE_SIZE = 50;

/** Limite de produtos/UFs exibidos nos gráficos de ranking */
export const CHART_TOP_N = 10;
