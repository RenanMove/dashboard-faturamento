// ============================================================
// lib/csvParser.ts
// Leitura e parsing do CSV — camada de acesso a dados
//
// PONTO DE EXTENSÃO FUTURO:
//   Substitua getSalesData() por uma chamada à API/banco
//   sem precisar alterar nenhum componente visual.
// ============================================================

import Papa from "papaparse";
import type { RawCSVRow, SaleRecord } from "@/types";
import { SALES_CSV_URL } from "@/config/goals";

// ── Normalização de strings ───────────────────────────────────────────────────

/**
 * Normaliza uma string para comparação tolerante:
 * lowercase + sem acentos + pontuação→espaço + sem espaços duplos + trim.
 *
 * Exemplos:
 *   "Valor Total Líquido" → "valor total liquido"
 *   "DT. Emissão"         → "dt  emissao" → "dt emissao"
 */
function normalize(str: string): string {
  return str
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // remove diacríticos
    .replace(/[^\w\s]/g, " ")        // pontuação/especiais → espaço
    .replace(/\s+/g, " ")
    .trim();
}

// ── Aliases de colunas ────────────────────────────────────────────────────────

/**
 * Para cada campo do SaleRecord, lista todos os nomes de coluna aceitos.
 * A comparação é sempre feita via normalize(), então não precisa
 * repetir variações de acento — basta listar as variações semânticas.
 *
 * Ordem importa: o primeiro alias que casar na planilha vence.
 */
const COLUMN_ALIASES: Record<keyof SaleRecord, string[]> = {
  numero: [
    "numero",
    "número",
    "num",
    "nf",
    "nota",
    "nro",
    "nr nota",
    "numero da nota",
    "numero nf",
    "nota fiscal",
    "nr nf",
    "num nota",
    "nf numero",
    "numero nota fiscal",
  ],
  cliente: [
    "cliente",
    "nome do cliente",
    "nome cliente",
    "razao social",
    "nome fantasia",
    "fantasia",
    "empresa",
    "destinatario",
    "comprador",
  ],
  cfop: [
    "cfop",
    "cod cfop",
    "codigo cfop",
  ],
  dataEmissao: [
    "data de emissao",
    "data emissao",
    "data emissão",
    "data de emissão",
    "dt emissao",
    "dt emissão",
    "dt de emissao",
    "data da nota",
    "data nota",
    "emissao",
    "emissão",
    "data",
    "data nf",
    "dt nf",
    "data fatura",
    "data pedido",
    "data de emissão da nota",
  ],
  uf: [
    "uf",
    "estado",
    "estado uf",
    "uf destino",
    "estado destino",
    "uf cliente",
    "uf do cliente",
  ],
  descricao: [
    "descricao",
    "descricao item",
    "descricao do produto",
    "descrição",
    "descricao produto",
    "produto",
    "desc",
    "item",
    "nome do produto",
    "produto servico",
    "material",
    "servico",
  ],
  codigo: [
    "codigo",
    "codigo produto",
    "cod",
    "cod produto",
    "sku",
    "referencia",
    "cod item",
    "código do produto",
  ],
  unidade: [
    "unidade",
    "un",
    "und",
    "unid",
    "unidade medida",
    "un medida",
    "unidade de medida",
  ],
  quantidade: [
    "quantidade",
    "qtd",
    "qtde",
    "qty",
    "quant",
    "qt",
    "qtd item",
    "quantidade item",
    "qtde item",
  ],
  valorUnitario: [
    "valor unitario",
    "vl unitario",
    "preco unitario",
    "preco unit",
    "vl unit",
    "valor unit",
    "unit",
    "unitario",
  ],
  vendedor: [
    "vendedor",
    "nome do vendedor",
    "vendedor nome",
    "nome vendedor",
    "representante",
    "vendedor a",
    "consultor",
    "consultor comercial",
    "agente",
    "responsavel",
    "atendente",
    "comercial",
    "vendedora",
  ],
  frete: [
    "frete",
    "vl frete",
    "valor frete",
    "vlr frete",
    "valor do frete",
  ],
  valorTotalLiquido: [
    // Do mais específico ao mais genérico — evita capturar coluna errada
    "valor total liquido",
    "vl total liquido",
    "total liquido",
    "valor liquido",
    "total nota",
    "valor total nota",
    "total da nota",
    "valor final",
    "total final",
    "vl total",
    "vlr total",
    "valor total",
    "valor nf",
    "valor nota",
    "total",
  ],
  situacao: [
    "situacao",
    "status",
    "situacao nota",
    "status nota",
    "situacao nf",
    "situação",
  ],
  icms: [
    "icms",
    "vl icms",
    "valor icms",
    "vlr icms",
  ],
  pis: [
    "pis",
    "vl pis",
    "valor pis",
  ],
  cofins: [
    "cofins",
    "vl cofins",
    "valor cofins",
  ],
  ipi: [
    "ipi",
    "vl ipi",
    "valor ipi",
  ],
};

// ── Índice de colunas ─────────────────────────────────────────────────────────

/**
 * Constrói { headerNormalizado → headerOriginal } a partir dos cabeçalhos
 * reais do CSV. Usado para lookup O(1) durante o parsing de cada linha.
 */
function buildColumnIndex(headers: string[]): Record<string, string> {
  const index: Record<string, string> = {};
  for (const h of headers) {
    index[normalize(h)] = h;
  }
  return index;
}

/**
 * Retorna o valor bruto de um campo tentando cada alias em ordem.
 * Retorna "" se nenhum alias casar com nenhum header real.
 */
function getField(
  row: RawCSVRow,
  columnIndex: Record<string, string>,
  field: keyof SaleRecord
): string {
  for (const alias of COLUMN_ALIASES[field] ?? []) {
    const originalKey = columnIndex[normalize(alias)];
    if (originalKey !== undefined && row[originalKey] !== undefined) {
      const val = row[originalKey];
      return typeof val === "string" ? val : String(val ?? "");
    }
  }
  return "";
}

// ── Conversores ───────────────────────────────────────────────────────────────

/**
 * Converte valor monetário brasileiro (ou internacional) para float.
 *
 * Casos cobertos:
 *   "1.234,56"    → 1234.56   (BR com milhar)
 *   "1234,56"     → 1234.56   (BR sem milhar)
 *   "1234.56"     → 1234.56   (US/internacional)
 *   "R$ 1.234,56" → 1234.56
 *   "-" / ""      → 0
 *   "-1.234,56"   → -1234.56  (devolução)
 */
export function parseBRCurrency(value: string): number {
  if (!value) return 0;
  let s = value.trim().replace(/[R$\u00A0\s]/g, ""); // remove R$, nbsp, espaços
  if (!s || s === "-" || s === "–") return 0;

  // Sinal negativo
  const negative = s.startsWith("-");
  if (negative) s = s.slice(1);

  let num: number;
  if (s.includes(",")) {
    // Formato BR: pontos são milhar, vírgula é decimal
    num = parseFloat(s.replace(/\./g, "").replace(",", "."));
  } else {
    // Formato US ou inteiro
    num = parseFloat(s.replace(/[^\d.]/g, ""));
  }

  if (isNaN(num)) return 0;
  return negative ? -num : num;
}

/**
 * Converte string de data para objeto Date, ignorando o horário.
 *
 * Formatos aceitos (com ou sem parte de horário):
 *   DD/MM/YYYY
 *   DD/MM/YY
 *   DD/MM/YYYY HH:mm
 *   DD/MM/YYYY HH:mm:ss
 *   YYYY-MM-DD
 *   YYYY-MM-DD HH:mm:ss
 *   YYYY-MM-DDTHH:mm:ss  (ISO 8601)
 *
 * Retorna new Date(NaN) apenas se o valor for realmente ilegível.
 */
export function parseDate(value: string): Date {
  if (!value) return new Date(NaN);

  // Remove BOM e espaços laterais
  const raw = value.replace(/^\uFEFF/, "").trim();
  if (!raw) return new Date(NaN);

  // ── 1. DD/MM/YYYY (com horário opcional) ───────────────────────────
  // Cobre: "31/01/2024", "01/01/24", "31/01/2024 08:30", "31/01/2024 08:30:00"
  const brRe = /^(\d{1,2})\/(\d{1,2})\/(\d{2,4})(?:[\sT]\d{1,2}:\d{2}(?::\d{2})?)?/;
  const brMatch = raw.match(brRe);
  if (brMatch) {
    const d = parseInt(brMatch[1], 10);
    const m = parseInt(brMatch[2], 10);
    const yRaw = brMatch[3];
    const y = yRaw.length === 2 ? 2000 + parseInt(yRaw, 10) : parseInt(yRaw, 10);
    if (m >= 1 && m <= 12 && d >= 1 && d <= 31 && y >= 1900 && y <= 2200) {
      return new Date(y, m - 1, d);
    }
  }

  // ── 2. YYYY-MM-DD (com horário/T opcional) ─────────────────────────
  // Cobre: "2024-01-31", "2024-01-31 08:30:00", "2024-01-31T08:30:00Z"
  const isoRe = /^(\d{4})-(\d{2})-(\d{2})(?:[\sT]\d{1,2}:\d{2}(?::\d{2})?)?/;
  const isoMatch = raw.match(isoRe);
  if (isoMatch) {
    const y = parseInt(isoMatch[1], 10);
    const m = parseInt(isoMatch[2], 10);
    const d = parseInt(isoMatch[3], 10);
    if (m >= 1 && m <= 12 && d >= 1 && d <= 31 && y >= 1900 && y <= 2200) {
      return new Date(y, m - 1, d);
    }
  }

  // ── 3. Fallback: parser nativo do JS ────────────────────────────────
  // Útil para formatos menos comuns que o Google Sheets pode gerar
  const fallback = new Date(raw);
  if (!isNaN(fallback.getTime())) {
    // Normaliza para meia-noite local (evita problemas de fuso)
    return new Date(fallback.getFullYear(), fallback.getMonth(), fallback.getDate());
  }

  return new Date(NaN);
}

/**
 * Normaliza o nome do vendedor — capitaliza e trata vazios/traços.
 */
function normalizeVendedor(value: string): string {
  const s = value.trim();
  if (!s || s === "-" || s === "–" || s.toLowerCase() === "null" || s.toLowerCase() === "n/a") {
    return "Sem Vendedor";
  }
  return s
    .split(/\s+/)
    .map((w) => (w ? w.charAt(0).toUpperCase() + w.slice(1).toLowerCase() : ""))
    .join(" ");
}

// ── Tipos internos de debug ───────────────────────────────────────────────────

interface ParseStats {
  totalRows: number;
  validRecords: number;
  discardedByDate: number;
}

// ── Transformação linha → SaleRecord ─────────────────────────────────────────

/**
 * Converte uma linha bruta em SaleRecord.
 * Retorna null (e atualiza stats) apenas se a data for ilegível.
 * Valores zero são mantidos (cancelamentos, ajustes, etc.).
 */
function transformRow(
  row: RawCSVRow,
  columnIndex: Record<string, string>,
  stats: ParseStats
): SaleRecord | null {
  const get = (f: keyof SaleRecord) => getField(row, columnIndex, f);

  const rawDate = get("dataEmissao");
  const dataEmissao = parseDate(rawDate);

  if (isNaN(dataEmissao.getTime())) {
    stats.discardedByDate++;
    // Loga apenas as primeiras 5 ocorrências para não poluir
    if (stats.discardedByDate <= 5) {
      console.warn(
        `[csvParser] ⚠️  Data inválida (linha ${stats.totalRows}) — raw: "${rawDate}"`,
        "| primeiros campos:",
        Object.entries(row).slice(0, 4).map(([k, v]) => `${k}="${v}"`).join(", ")
      );
    }
    return null;
  }

  return {
    numero:            get("numero").trim(),
    cliente:           get("cliente").trim(),
    cfop:              get("cfop").trim(),
    dataEmissao,
    uf:                get("uf").trim().toUpperCase(),
    descricao:         get("descricao").trim(),
    codigo:            get("codigo").trim(),
    unidade:           get("unidade").trim(),
    quantidade:        parseBRCurrency(get("quantidade")),
    valorUnitario:     parseBRCurrency(get("valorUnitario")),
    vendedor:          normalizeVendedor(get("vendedor")),
    frete:             parseBRCurrency(get("frete")),
    valorTotalLiquido: parseBRCurrency(get("valorTotalLiquido")),
    situacao:          get("situacao").trim(),
    icms:              parseBRCurrency(get("icms")),
    pis:               parseBRCurrency(get("pis")),
    cofins:            parseBRCurrency(get("cofins")),
    ipi:               parseBRCurrency(get("ipi")),
  };
}

// ── Ponto de entrada principal ────────────────────────────────────────────────

/**
 * Busca o CSV público e retorna os registros transformados.
 *
 * PONTO DE MIGRAÇÃO FUTURA:
 *   Substitua este corpo por uma chamada à sua API:
 *     const res = await fetch('/api/sales')
 *     return res.json()
 */
export async function getSalesData(): Promise<SaleRecord[]> {
  const response = await fetch(SALES_CSV_URL, { cache: "no-store" });
  if (!response.ok) {
    throw new Error(
      `Falha ao buscar CSV: HTTP ${response.status} ${response.statusText}\nURL: ${SALES_CSV_URL}`
    );
  }
  const csvText = await response.text();
  return parseCSV(csvText);
}

/**
 * Parseia texto CSV bruto → SaleRecord[].
 * Exportado separadamente para facilitar testes unitários futuros.
 */
export function parseCSV(csvText: string): SaleRecord[] {
  // Remove BOM UTF-8 que o Google Sheets às vezes inclui
  const cleanedText = csvText.replace(/^\uFEFF/, "");

  const result = Papa.parse<RawCSVRow>(cleanedText, {
    header: true,
    skipEmptyLines: "greedy",   // ignora linhas com só espaços/tabs
    transformHeader: (h: string) => h.trim(), // trim em todos os headers
  });

  if (result.errors.length > 0) {
    console.warn("[csvParser] Erros PapaParse:", result.errors.slice(0, 5));
  }

  if (!result.data || result.data.length === 0) {
    console.error(
      "[csvParser] ❌ CSV retornou 0 linhas de dados.\n" +
      "→ Verifique se a planilha está publicada publicamente (Arquivo → Publicar na web → CSV)\n" +
      `→ URL usada: ${SALES_CSV_URL}`
    );
    return [];
  }

  // ── Debug: cabeçalhos e mapeamento ────────────────────────────────────
  const headers = Object.keys(result.data[0]);
  const columnIndex = buildColumnIndex(headers);

  console.group("[csvParser] 🗂  Diagnóstico do CSV");
  console.log(`📋 Headers detectados (${headers.length}):`, headers);

  const criticalFields: (keyof SaleRecord)[] = [
    "dataEmissao",
    "valorTotalLiquido",
    "vendedor",
    "cliente",
    "uf",
    "descricao",
    "numero",
  ];

  console.log("🔍 Mapeamento dos campos críticos:");
  for (const field of criticalFields) {
    let mapped = "❌ NÃO ENCONTRADO";
    for (const alias of COLUMN_ALIASES[field] ?? []) {
      const key = columnIndex[normalize(alias)];
      if (key !== undefined) {
        mapped = `✅ "${key}"  (via alias "${alias}")`;
        break;
      }
    }
    console.log(`   ${field.padEnd(22)} → ${mapped}`);
  }

  console.log(`\n📊 Total de linhas brutas no CSV: ${result.data.length}`);

  // ── Transformação ──────────────────────────────────────────────────────
  const stats: ParseStats = { totalRows: 0, validRecords: 0, discardedByDate: 0 };
  const records: SaleRecord[] = [];

  for (const row of result.data) {
    stats.totalRows++;
    const record = transformRow(row, columnIndex, stats);
    if (record) {
      records.push(record);
      stats.validRecords++;
    }
  }

  // ── Resumo ─────────────────────────────────────────────────────────────
  console.log(`\n✅ Registros válidos:              ${stats.validRecords}`);
  console.log(`❌ Descartados (data inválida):    ${stats.discardedByDate}`);
  const otherDiscarded = stats.totalRows - stats.validRecords - stats.discardedByDate;
  if (otherDiscarded > 0) {
    console.log(`⚠️  Descartados (outros motivos):  ${otherDiscarded}`);
  }

  if (records.length > 0) {
    const r = records[0];
    console.log("\n🧪 Primeiro registro parseado (sample):", {
      numero:            r.numero || "(vazio)",
      cliente:           r.cliente || "(vazio)",
      dataEmissao:       r.dataEmissao.toLocaleDateString("pt-BR"),
      vendedor:          r.vendedor,
      uf:                r.uf || "(vazio)",
      valorTotalLiquido: r.valorTotalLiquido,
    });
  } else {
    console.error(
      "\n❌ Nenhum registro válido após parsing.\n" +
      "→ Os cabeçalhos acima não casaram com nenhum alias conhecido.\n" +
      "→ Copie os headers reais da planilha e adicione em COLUMN_ALIASES em lib/csvParser.ts"
    );
  }

  console.groupEnd();
  return records;
}
