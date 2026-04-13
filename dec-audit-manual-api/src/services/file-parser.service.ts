import fs from 'fs';
import path from 'path';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import { query } from '../db/pool';
import { ParsedFileData, ParsedAuditFiles } from '../types/parser.types';

// ─── Header string normalization (handles non-breaking spaces) ────────────────
function normalizeHeaderStr(raw: string): string {
  return raw
    .replace(/\xa0/g, ' ')    // non-breaking space → space
    .replace(/\u202f/g, ' ')  // narrow no-break space → space
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
    // Normalize accented characters so "título" and "titulo" both match
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, ''); // strip combining diacritics
}

// ─── Per-file column maps (Spanish + English → canonical internal key) ────────
const COLUMN_MAPS: Record<string, Record<string, string>> = {
  campaign_performance: {
    'estado de la campaña': 'campaign_status',
    'campaign status': 'campaign_status',
    'campaña': 'campaign',
    'campaign': 'campaign',
    'presupuesto': 'budget',
    'budget': 'budget',
    'tipo de campaña': 'campaign_type',
    'campaign type': 'campaign_type',
    'impr.': 'impressions',
    'impressions': 'impressions',
    'clics': 'clicks',
    'clicks': 'clicks',
    'costo': 'cost',
    'cost': 'cost',
    'conversiones': 'conversions',
    'conversions': 'conversions',
    'costo/conv.': 'cost_per_conversion',
    'cost / conv.': 'cost_per_conversion',
    'prom. cpc': 'avg_cpc',
    'avg. cpc': 'avg_cpc',
    'estrategia de oferta': 'bid_strategy',
    'bid strategy': 'bid_strategy',
    'tipo de estrategia de oferta': 'bid_strategy_type',
    'bid strategy type': 'bid_strategy_type',
    'valor de conv.': 'conversion_value',
    'valor de conv./costo': 'roas',
    'conv. value/cost': 'roas',
    'porcentaje de conv.': 'conversion_rate',
    'conv. rate': 'conversion_rate',
    'ctr': 'ctr',
    'estado': 'status',
    'status': 'status',
    'código de moneda': 'currency',
    'currency code': 'currency',
    'nivel de optimización': 'optimization_score',
    'optimization score': 'optimization_score',
    'impr. cuota de búsq.': 'search_impr_share',
    'search impr. share': 'search_impr_share',
    'impr. perd. clasif. búsq.': 'lost_is_rank',
    'search lost is (rank)': 'lost_is_rank',
    'impr. perd. presupuesto búsq.': 'lost_is_budget',
    'search lost is (budget)': 'lost_is_budget',
    'objetivos': 'conversion_objectives',
    'cpm prom.': 'avg_cpm',
    'avg. cpm': 'avg_cpm',
  },
  keywords: {
    'estado de palabras clave': 'keyword_status',
    'keyword status': 'keyword_status',
    'palabra clave': 'keyword',
    'keyword': 'keyword',
    'tipo de concordancia': 'match_type',
    'match type': 'match_type',
    'campaña': 'campaign',
    'campaign': 'campaign',
    'grupo de anuncios': 'ad_group',
    'ad group': 'ad_group',
    'estado': 'status',
    'status': 'status',
    'url final': 'final_url',
    'final url': 'final_url',
    'impr.': 'impressions',
    'impressions': 'impressions',
    'clics': 'clicks',
    'clicks': 'clicks',
    'costo': 'cost',
    'cost': 'cost',
    'conversiones': 'conversions',
    'conversions': 'conversions',
    'costo/conv.': 'cost_per_conversion',
    'cost / conv.': 'cost_per_conversion',
    'prom. cpc': 'avg_cpc',
    'avg. cpc': 'avg_cpc',
    'cpc máx.': 'max_cpc',
    'max cpc': 'max_cpc',
    'ctr': 'ctr',
    'código de moneda': 'currency',
    'nivel de calidad': 'quality_score',
    'quality score': 'quality_score',
    'exp. pág. dest.': 'landing_page_exp',
    'landing page exp.': 'landing_page_exp',
    'relevancia del anuncio': 'ad_relevance',
    'ad relevance': 'ad_relevance',
    'ctr esperado': 'expected_ctr',
    'exp. ctr': 'expected_ctr',
  },
  search_terms: {
    'término de búsqueda': 'search_term',
    'search term': 'search_term',
    'tipo de concordancia': 'match_type',
    'match type': 'match_type',
    'agregadas/excluidas': 'added_excluded',
    'added/excluded': 'added_excluded',
    'campaña': 'campaign',
    'campaign': 'campaign',
    'grupo de anuncios': 'ad_group',
    'ad group': 'ad_group',
    'clics': 'clicks',
    'clicks': 'clicks',
    'impr.': 'impressions',
    'impressions': 'impressions',
    'costo': 'cost',
    'cost': 'cost',
    'conversiones': 'conversions',
    'conversions': 'conversions',
    'costo/conv.': 'cost_per_conversion',
    'cost / conv.': 'cost_per_conversion',
    'prom. cpc': 'avg_cpc',
    'avg. cpc': 'avg_cpc',
    'tipo de campaña': 'campaign_type',
    'campaign type': 'campaign_type',
    'ctr': 'ctr',
    'código de moneda': 'currency',
  },
  negative_keywords: {
    'palabra clave negativa': 'negative_keyword',
    'negative keyword': 'negative_keyword',
    'palabra clave o lista': 'keyword_or_list',
    'campaña': 'campaign',
    'campaign': 'campaign',
    'grupo de anuncios': 'ad_group',
    'ad group': 'ad_group',
    'nivel': 'level',
    'level': 'level',
    'tipo de concordancia': 'match_type',
    'match type': 'match_type',
  },
  change_history: {
    'fecha y hora': 'datetime',
    'date/time': 'datetime',
    'usuario': 'user',
    'user': 'user',
    'campaña': 'campaign',
    'campaign': 'campaign',
    'grupo de anuncios': 'ad_group',
    'ad group': 'ad_group',
    'cambios': 'changes',
    'changes': 'changes',
  },
  asset_groups_search: {
    'estado del anuncio': 'ad_status',
    'ad status': 'ad_status',
    'url final': 'final_url',
    'final url': 'final_url',
    'título 1': 'headline_1',
    'headline 1': 'headline_1',
    'título 2': 'headline_2',
    'headline 2': 'headline_2',
    'título 3': 'headline_3',
    'headline 3': 'headline_3',
    'descripción': 'description_1',
    'descripción 1': 'description_1',
    'description 1': 'description_1',
    'descripción 2': 'description_2',
    'description 2': 'description_2',
    'descripción 3': 'description_3',
    'descripción 4': 'description_4',
    'campaña': 'campaign',
    'campaign': 'campaign',
    'grupo de anuncios': 'ad_group',
    'ad group': 'ad_group',
    'calidad del anuncio': 'ad_strength',
    'ad strength': 'ad_strength',
    'tipo de anuncio': 'ad_type',
    'ad type': 'ad_type',
    'estado': 'status',
    'status': 'status',
    'clics': 'clicks',
    'clicks': 'clicks',
    'impr.': 'impressions',
    'impressions': 'impressions',
    'costo': 'cost',
    'cost': 'cost',
    'conversiones': 'conversions',
    'conversions': 'conversions',
    'ruta 1': 'path_1',
    'path 1': 'path_1',
    'ruta 2': 'path_2',
    'path 2': 'path_2',
  },
  asset_groups_pmax: {
    'estado de grupos de recursos': 'asset_group_status',
    'grupo de recursos': 'asset_group',
    'asset group': 'asset_group',
    'campaña': 'campaign',
    'campaign': 'campaign',
    'título': 'titles',
    'títulos largos': 'long_titles',
    'long headlines': 'long_titles',
    'descripción': 'descriptions',
    'descriptions': 'descriptions',
    'calidad del anuncio': 'ad_strength',
    'ad strength': 'ad_strength',
    'estado': 'status',
    'status': 'status',
    'indicador de público': 'audience_signal',
    'audience signal': 'audience_signal',
    'temas de búsqueda': 'search_themes',
    'search themes': 'search_themes',
    'clics': 'clicks',
    'clicks': 'clicks',
    'impr.': 'impressions',
    'impressions': 'impressions',
    'costo': 'cost',
    'cost': 'cost',
    'conversiones': 'conversions',
    'conversions': 'conversions',
    'costo/conv.': 'cost_per_conversion',
    'cost / conv.': 'cost_per_conversion',
  },
  asset_groups_demand_gen: {
    'estado del anuncio': 'ad_status',
    'ad status': 'ad_status',
    'url final': 'final_url',
    'final url': 'final_url',
    'título': 'title',
    'titulo': 'title',
    'title': 'title',
    // Long titles — multiple variants for accents + non-breaking spaces
    'título largo 1': 'long_title_1',
    'titulo largo 1': 'long_title_1',
    'título largo 2': 'long_title_2',
    'titulo largo 2': 'long_title_2',
    'título largo 3': 'long_title_3',
    'titulo largo 3': 'long_title_3',
    'títulos largos': 'long_titles',
    'titulos largos': 'long_titles',
    'long headline': 'long_title_1',
    'long headline 1': 'long_title_1',
    'long headline 2': 'long_title_2',
    'long headline 3': 'long_title_3',
    'nombre del anuncio': 'ad_name',
    'ad name': 'ad_name',
    'campaña': 'campaign',
    'campaign': 'campaign',
    'grupo de anuncios': 'ad_group',
    'ad group': 'ad_group',
    'calidad del anuncio': 'ad_strength',
    'ad strength': 'ad_strength',
    'tipo de anuncio': 'ad_type',
    'ad type': 'ad_type',
    'clics': 'clicks',
    'clicks': 'clicks',
    'impr.': 'impressions',
    'impressions': 'impressions',
    'costo': 'cost',
    'cost': 'cost',
    'conversiones': 'conversions',
    'conversions': 'conversions',
  },
};

// ─── Auto-detect which row contains the real headers ─────────────────────────
// Normalized (no accents) so comparison works after normalizeHeaderStr()
const HEADER_KEYWORDS = [
  'campana', 'campaign', 'palabra clave', 'keyword',
  'termino de busqueda', 'search term', 'grupo de anuncios',
  'ad group', 'estado', 'status', 'impr', 'clics', 'clicks',
  'costo', 'cost', 'conversiones', 'conversions',
];

function findHeaderRow(rows: unknown[][]): number {
  for (let i = 0; i < Math.min(5, rows.length); i++) {
    const row = rows[i] as unknown[];
    const cells = row.filter((c) => c !== '' && c !== null && c !== undefined);
    if (cells.length < 3) continue;
    const rowText = cells.map((c) => normalizeHeaderStr(String(c))).join(' ');
    const matches = HEADER_KEYWORDS.filter((kw) => rowText.includes(kw)).length;
    if (matches >= 2) return i;
  }
  return 0;
}

// ─── Pre-normalize all COLUMN_MAP keys so accent-stripping is consistent ──────
const COLUMN_MAPS_NORMALIZED: Record<string, Record<string, string>> = {};
for (const [fileKey, map] of Object.entries(COLUMN_MAPS)) {
  COLUMN_MAPS_NORMALIZED[fileKey] = {};
  for (const [key, val] of Object.entries(map)) {
    COLUMN_MAPS_NORMALIZED[fileKey][normalizeHeaderStr(key)] = val;
  }
}

// ─── Resolve a raw header string → canonical internal key ────────────────────
function resolveColumn(raw: string, fileKey: string): string {
  const normalized = normalizeHeaderStr(raw);
  const map = COLUMN_MAPS_NORMALIZED[fileKey];
  if (map) {
    const hit = map[normalized];
    if (hit) return hit;
  }
  // fallback: slug-ify
  return normalized.replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '');
}

// ─── Clean a raw cell value ───────────────────────────────────────────────────
function cleanValue(value: unknown): unknown {
  if (value === null || value === undefined || value === '') return null;
  const str = String(value).trim();
  if (str === '--' || str === '-' || str === 'N/A' || str === 'desconocido') return null;
  if (typeof value === 'number') return value;
  // Try to parse numeric strings: "1,234.56" → 1234.56
  const numStr = str.replace(/,/g, '').replace(/\$/g, '').replace(/%$/, '');
  const num = parseFloat(numStr);
  if (!isNaN(num) && isFinite(num) && numStr.length > 0) return num;
  return str;
}

// ─── Filter Total/summary rows ────────────────────────────────────────────────
const MAIN_FIELD_BY_KEY: Record<string, string> = {
  campaign_performance: 'campaign',
  campaigns: 'campaign',
  keywords: 'keyword',
  search_terms: 'search_term',
  negative_keywords: 'negative_keyword',
  asset_groups_search: 'campaign',
  asset_groups_pmax: 'campaign',
  asset_groups_demand_gen: 'campaign',
};

function isDataRow(row: Record<string, unknown>, fileKey: string): boolean {
  const mainField = MAIN_FIELD_BY_KEY[fileKey];
  if (!mainField) return true;
  const value = row[mainField];
  if (!value) return false;
  const s = String(value).toLowerCase();
  if (s.startsWith('total') || s.startsWith('resumen')) return false;
  return true;
}

// ─── Build typed rows from raw 2D array ──────────────────────────────────────
function buildRows(
  raw2d: unknown[][],
  headerRowIdx: number,
  fileKey: string,
): { headers: string[]; rows: Record<string, unknown>[]; normalizedHeaders: Record<string, string> } {
  const rawHeaderCells = (raw2d[headerRowIdx] as unknown[]).map((h) => String(h ?? ''));
  const normalizedHeaders: Record<string, string> = {};
  for (const h of rawHeaderCells) {
    normalizedHeaders[h] = resolveColumn(h, fileKey);
  }
  const headers = rawHeaderCells.map((h) => normalizedHeaders[h]);

  const rows: Record<string, unknown>[] = [];
  for (let i = headerRowIdx + 1; i < raw2d.length; i++) {
    const rawRow = raw2d[i] as unknown[];
    const row: Record<string, unknown> = {};
    for (let j = 0; j < rawHeaderCells.length; j++) {
      const canonical = normalizedHeaders[rawHeaderCells[j]];
      if (canonical) row[canonical] = cleanValue(rawRow[j]);
    }
    if (isDataRow(row, fileKey)) rows.push(row);
  }

  return { headers, rows, normalizedHeaders };
}

// ─── ExcelJS fallback (async) ─────────────────────────────────────────────────
async function parseWithExcelJS(filePath: string): Promise<unknown[][]> {
  // Dynamic import so it only loads when needed
  const ExcelJS = await import('exceljs');
  const workbook = new ExcelJS.default.Workbook();
  await workbook.xlsx.readFile(filePath);
  const sheet = workbook.worksheets[0];
  const rows: unknown[][] = [];
  sheet.eachRow((row) => {
    // row.values is 1-indexed with undefined at [0]
    rows.push((row.values as unknown[]).slice(1));
  });
  return rows;
}

// ─── Parse a single file (returns 2D raw array + resolved rows) ───────────────
async function parseFile(
  filePath: string,
  fileKey: string,
): Promise<{ headers: string[]; rows: Record<string, unknown>[]; normalizedHeaders: Record<string, string>; headerRowIdx: number; mappedCount: number; totalColumns: number }> {
  const ext = path.extname(filePath).toLowerCase();
  let raw2d: unknown[][] = [];

  if (ext === '.csv') {
    const content = fs.readFileSync(filePath, 'utf-8');
    const result = Papa.parse<unknown[]>(content, { header: false, skipEmptyLines: true });
    raw2d = result.data;
  } else if (ext === '.xlsx' || ext === '.xls') {
    let xlsxOk = false;
    try {
      const buffer = fs.readFileSync(filePath);
      const workbook = XLSX.read(buffer, { type: 'buffer' });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      raw2d = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' });
      xlsxOk = true;
    } catch (xlsxErr) {
      console.warn(`[file-parser] XLSX parse failed: ${(xlsxErr as Error).message} — retrying with exceljs...`);
    }
    if (!xlsxOk) {
      try {
        raw2d = await parseWithExcelJS(filePath);
        console.log(`[file-parser]   OK with exceljs: ${raw2d.length} raw rows`);
      } catch (ejsErr) {
        console.warn(`[file-parser] exceljs also failed: ${(ejsErr as Error).message} — trying CSV fallback`);
        const content = fs.readFileSync(filePath, 'utf-8');
        const result = Papa.parse<unknown[]>(content, { header: false, skipEmptyLines: true });
        if (result.errors.length > 0 && result.data.length === 0) {
          throw new Error(`Unable to parse ${path.basename(filePath)} as XLSX, exceljs, or CSV`);
        }
        raw2d = result.data;
        console.log(`[file-parser]   OK as CSV fallback: ${raw2d.length} raw rows`);
      }
    }
  } else {
    throw new Error(`Unsupported file type: ${ext}`);
  }

  const headerRowIdx = findHeaderRow(raw2d);
  const { headers, rows, normalizedHeaders } = buildRows(raw2d, headerRowIdx, fileKey);

  // Count how many columns were mapped vs total
  const totalColumns = headers.length;
  const fileMap = COLUMN_MAPS[fileKey] ?? {};
  const rawHeaders = (raw2d[headerRowIdx] as unknown[]).map((h) => normalizeHeaderStr(String(h ?? '')));
  const mappedCount = rawHeaders.filter((h) => fileMap[h] !== undefined).length;

  return { headers, rows, normalizedHeaders, headerRowIdx, mappedCount, totalColumns };
}

// ─── Clean numeric values (exported for use in analyzers) ────────────────────
export function toNum(val: unknown): number | null {
  if (val === null || val === undefined || val === '') return null;
  if (typeof val === 'number') return isNaN(val) ? null : val;
  const s = String(val).replace(/[%,$\s]/g, '').replace(',', '.');
  const n = parseFloat(s);
  return isNaN(n) ? null : n;
}

export function toStr(val: unknown): string {
  if (val === null || val === undefined) return '';
  return String(val).trim();
}

// ─── FILE KEY → ParsedFileData ────────────────────────────────────────────────
async function parseAuditFile(
  auditId: string,
  fileKey: string,
): Promise<ParsedFileData | undefined> {
  const rows = await query<{ stored_path: string; file_name: string }>(
    'SELECT stored_path, file_name FROM audit_files WHERE audit_id = $1 AND file_key = $2',
    [auditId, fileKey],
  );
  const file = rows[0];
  if (!file) return undefined;

  const ext = path.extname(file.stored_path).toLowerCase();
  console.log(`[file-parser] Parsing ${fileKey}: ${file.file_name} (${ext})`);

  let result: Awaited<ReturnType<typeof parseFile>>;
  try {
    result = await parseFile(file.stored_path, fileKey);
  } catch (err) {
    console.error(`[file-parser] ERROR parsing ${fileKey}: ${(err as Error).message}`);
    throw err;
  }

  const { headers, rows: dataRows, normalizedHeaders, headerRowIdx, mappedCount, totalColumns } = result;
  console.log(`[file-parser]   Header row detected at: ${headerRowIdx}`);
  console.log(`[file-parser]   Columns mapped: ${totalColumns} found, ${mappedCount} mapped, ${totalColumns - mappedCount} ignored`);
  console.log(`[file-parser]   Rows parsed: ${dataRows.length} data rows (${headerRowIdx + 1} header rows skipped)`);
  if (dataRows.length > 0) {
    const sample = Object.fromEntries(Object.entries(dataRows[0]).slice(0, 5));
    console.log(`[file-parser]   Sample row 0:`, sample);
  }

  // Update parsed_rows count in DB
  await query(
    'UPDATE audit_files SET parsed_rows = $1, parsed_at = NOW() WHERE audit_id = $2 AND file_key = $3',
    [dataRows.length, auditId, fileKey],
  );

  return {
    fileKey,
    rows: dataRows,
    headers,
    rowCount: dataRows.length,
    normalizedHeaders,
  };
}

// ─── Parse all uploaded files for an audit ───────────────────────────────────
export const fileParserService = {
  async parseAll(auditId: string): Promise<ParsedAuditFiles> {
    const fileKeys = await query<{ file_key: string }>(
      'SELECT file_key FROM audit_files WHERE audit_id = $1',
      [auditId],
    );

    const result: ParsedAuditFiles = {};
    const keyMap: Record<string, keyof ParsedAuditFiles> = {
      // canonical keys
      campaigns: 'campaigns',
      ad_groups: 'adGroups',
      keywords: 'keywords',
      search_terms: 'searchTerms',
      ads: 'ads',
      extensions: 'extensions',
      conversion_actions: 'conversionActions',
      audience_segments: 'audienceSegments',
      // frontend file keys
      campaign_performance: 'campaigns',
      negative_keywords: 'searchTerms',
      asset_groups_search: 'ads',
      asset_groups_pmax: 'ads',
      asset_groups_demand_gen: 'ads',
    };

    await Promise.all(
      fileKeys.map(async ({ file_key }) => {
        const field = keyMap[file_key];
        if (!field) return;
        const parsed = await parseAuditFile(auditId, file_key);
        if (parsed) (result as Record<string, ParsedFileData>)[field] = parsed;
      }),
    );

    // Summary log
    const summary = Object.entries(result)
      .map(([k, v]) => `${k}=${v.rowCount}`)
      .join(', ');
    console.log(`[file-parser] parseAll complete for audit=${auditId} — ${summary || 'no files'}`);

    return result;
  },
};
