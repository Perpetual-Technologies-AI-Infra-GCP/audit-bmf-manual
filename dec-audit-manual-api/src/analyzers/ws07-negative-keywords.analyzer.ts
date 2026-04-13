import { skipIfMissing, runWithAgent, loadConfig, toNum, toStr } from './_base';
import type { AnalyzerContext, AnalyzerResult, WorkstreamAnalyzer } from '../types/analyzer.types';

export const ws07NegativeKeywordsAnalyzer: WorkstreamAnalyzer = {
  workstreamId: 'ws07',
  workstreamName: 'Negative Keywords & Filtrado',
  requiredFiles: ['searchTerms'],

  async analyze(ctx: AnalyzerContext): Promise<AnalyzerResult> {
    const skip = skipIfMissing(ctx, 'ws07', this.workstreamName, 'searchTerms');
    if (skip) return skip;

    const config = await loadConfig('ws07', {
      wasteful_min_cost: 5,
      wasted_spend_warning_pct: 20,
      low_intent_patterns: 'qué es|gratis|becas completas|cómo|cuánto cuesta|requisitos',
    });

    const rows = ctx.files.searchTerms!.rows;

    let totalCost = 0;
    let zeroConvCost = 0;
    let addedAsNegative = 0;
    let excluded = 0;

    // Brand term detection (simple heuristics)
    const brandTerms: Record<string, unknown>[] = [];
    const wastefulTerms: Record<string, unknown>[] = [];

    for (const row of rows) {
      const term = toStr(row['search_term']).toLowerCase();
      const cost = toNum(row['cost']) ?? 0;
      const conv = toNum(row['conversions']) ?? 0;
      const status = toStr(row['search_term']).toLowerCase(); // some exports mark if excluded

      totalCost += cost;
      if (conv === 0) zeroConvCost += cost;
      if (status.includes('excluded') || status.includes('negativa')) excluded++;

      // High cost, zero conversions — potential negative
      if (cost > config.wasteful_min_cost && conv === 0) {
        wastefulTerms.push({
          term: toStr(row['search_term']).slice(0, 80),
          cost,
          clicks: toNum(row['clicks']),
          ctr: toNum(row['ctr']),
        });
      }
    }

    const wastedPct = totalCost > 0 ? (zeroConvCost / totalCost) * 100 : 0;
    wastefulTerms.sort((a, b) => (b['cost'] as number) - (a['cost'] as number));

    const metrics = {
      total_search_terms: rows.length,
      total_cost: Math.round(totalCost * 100) / 100,
      zero_conversion_cost: Math.round(zeroConvCost * 100) / 100,
      wasted_spend_pct: Math.round(wastedPct * 10) / 10,
      wasteful_terms_count: wastefulTerms.length,
      top_wasteful_terms: wastefulTerms.slice(0, 10),
      analyzer_config: config,
    };

    return runWithAgent(
      'ws07', this.workstreamName,
      'Evaluar la efectividad del filtrado de términos de búsqueda irrelevantes mediante palabras clave negativas.',
      'Cuantificar el gasto desperdiciado en términos de bajo rendimiento y proporcionar lista priorizada de negativos a agregar.',
      ctx, metrics,
      wastefulTerms.slice(0, 20),
    );
  },
};
