import { skipIfMissing, runWithAgent, loadConfig, toNum, toStr } from './_base';
import type { AnalyzerContext, AnalyzerResult, WorkstreamAnalyzer } from '../types/analyzer.types';

export const ws13SearchTermsAnalyzer: WorkstreamAnalyzer = {
  workstreamId: 'ws13',
  workstreamName: 'Search Terms & Intent Coverage',
  requiredFiles: ['searchTerms'],

  async analyze(ctx: AnalyzerContext): Promise<AnalyzerResult> {
    const skip = skipIfMissing(ctx, 'ws13', this.workstreamName, 'searchTerms');
    if (skip) return skip;

    const config = await loadConfig('ws13', {
      min_conversions_for_top: 2,
      min_cost_for_top: 10,
      opportunity_min_ctr: 5,
      opportunity_min_clicks: 5,
      long_tail_min_words: 4,
      head_term_max_words: 2,
    });

    const rows = ctx.files.searchTerms!.rows;

    let totalCost = 0;
    let totalConversions = 0;
    let totalClicks = 0;
    let totalImpressions = 0;

    const topByConv: Record<string, unknown>[] = [];
    const topByCost: Record<string, unknown>[] = [];
    const newOpportunities: Record<string, unknown>[] = [];

    for (const row of rows) {
      const cost = toNum(row['cost']) ?? 0;
      const conv = toNum(row['conversions']) ?? 0;
      const clicks = toNum(row['clicks']) ?? 0;
      const impr = toNum(row['impressions']) ?? 0;
      const term = toStr(row['search_term']);

      totalCost += cost;
      totalConversions += conv;
      totalClicks += clicks;
      totalImpressions += impr;

      const termData = {
        term: term.slice(0, 80),
        cost,
        conversions: conv,
        clicks,
        ctr: impr > 0 ? (clicks / impr) * 100 : 0,
        conversion_rate: clicks > 0 ? (conv / clicks) * 100 : 0,
      };

      if (conv >= config.min_conversions_for_top) topByConv.push(termData);
      if (cost >= config.min_cost_for_top) topByCost.push(termData);
      // High CTR, some clicks, zero conversions — potential new keyword
      if ((termData.ctr as number) > config.opportunity_min_ctr && clicks >= config.opportunity_min_clicks && conv === 0) newOpportunities.push(termData);
    }

    topByConv.sort((a, b) => (b['conversions'] as number) - (a['conversions'] as number));
    topByCost.sort((a, b) => (b['cost'] as number) - (a['cost'] as number));

    // Word count distribution (long tail vs head terms)
    const wordCounts = rows.map((r) => toStr(r['search_term']).split(/\s+/).length);
    const avgWords = wordCounts.length > 0 ? wordCounts.reduce((a, b) => a + b, 0) / wordCounts.length : 0;
    const longTailCount = wordCounts.filter((w) => w >= config.long_tail_min_words).length;
    const headTermCount = wordCounts.filter((w) => w <= config.head_term_max_words).length;

    const metrics = {
      total_search_terms: rows.length,
      total_cost: Math.round(totalCost * 100) / 100,
      total_conversions: totalConversions,
      overall_ctr: totalImpressions > 0 ? Math.round((totalClicks / totalImpressions) * 100 * 100) / 100 : 0,
      overall_conversion_rate: totalClicks > 0 ? Math.round((totalConversions / totalClicks) * 100 * 100) / 100 : 0,
      avg_words_per_term: Math.round(avgWords * 10) / 10,
      long_tail_terms_pct: rows.length > 0 ? Math.round((longTailCount / rows.length) * 100 * 10) / 10 : 0,
      head_term_pct: rows.length > 0 ? Math.round((headTermCount / rows.length) * 100 * 10) / 10 : 0,
      converting_terms: topByConv.length,
      high_ctr_no_conv_terms: newOpportunities.length,
      analyzer_config: config,
    };

    const sample = [
      ...topByConv.slice(0, 10),
      ...newOpportunities.slice(0, 5),
    ];

    return runWithAgent(
      'ws13', this.workstreamName,
      'Analizar los términos de búsqueda reales para identificar intenciones de usuario, oportunidades de nuevas keywords, y patrones de conversión.',
      'Identificar términos de alto rendimiento que deberían agregarse como keywords, gaps de cobertura de intención, y términos que revelan oportunidades de segmentación.',
      ctx, metrics, sample as unknown as Record<string, unknown>[],
    );
  },
};
