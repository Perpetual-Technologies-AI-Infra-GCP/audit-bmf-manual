import { skipIfMissing, runWithAgent, loadConfig, toNum, toStr, pct } from './_base';
import type { AnalyzerContext, AnalyzerResult, WorkstreamAnalyzer } from '../types/analyzer.types';

export const ws06MatchTypesAnalyzer: WorkstreamAnalyzer = {
  workstreamId: 'ws06',
  workstreamName: 'Match Types & Cobertura de Keywords',
  requiredFiles: ['keywords'],

  async analyze(ctx: AnalyzerContext): Promise<AnalyzerResult> {
    const skip = skipIfMissing(ctx, 'ws06', this.workstreamName, 'keywords');
    if (skip) return skip;

    const config = await loadConfig('ws06', {
      broad_dominant_threshold: 60,
      exact_missing_threshold: 5,
      imbalanced_threshold: 80,
      include_spend_by_match: true,
      include_conversions_by_match: true,
      brand_keywords_pattern: '',
    });

    const rows = ctx.files.keywords!.rows;

    const matchCount: Record<string, number> = { exact: 0, phrase: 0, broad: 0, bmm: 0, unknown: 0 };
    const matchCost: Record<string, number> = { exact: 0, phrase: 0, broad: 0, bmm: 0, unknown: 0 };
    const matchConv: Record<string, number> = { exact: 0, phrase: 0, broad: 0, bmm: 0, unknown: 0 };

    let totalKeywords = rows.length;
    let activeKeywords = 0;

    for (const row of rows) {
      const match = toStr(row['match_type']).toLowerCase();
      const cost = toNum(row['cost']) ?? 0;
      const conv = toNum(row['conversions']) ?? 0;
      const status = toStr(row['campaign_status']).toLowerCase();

      if (status.includes('activ') || status.includes('enabl')) activeKeywords++;

      let key: keyof typeof matchCount = 'unknown';
      if (match.includes('exact') || match.includes('exacta')) key = 'exact';
      else if (match.includes('phrase') || match.includes('frase')) key = 'phrase';
      else if (match.includes('broad') || match === 'amplia modificada' || match.includes('bmm') || match.includes('+')) key = 'bmm';
      else if (match.includes('broad') || match.includes('amplia')) key = 'broad';

      matchCount[key]++;
      matchCost[key] += cost;
      matchConv[key] += conv;
    }

    const totalCost = Object.values(matchCost).reduce((a, b) => a + b, 0);
    const totalConv = Object.values(matchConv).reduce((a, b) => a + b, 0);

    // Broad match risk: high cost, low conversions
    const broadPct = pct(matchCount.broad + matchCount.bmm, totalKeywords);
    const broadCostPct = totalCost > 0 ? ((matchCost.broad + matchCost.bmm) / totalCost) * 100 : 0;
    const exactCostPct = totalCost > 0 ? (matchCost.exact / totalCost) * 100 : 0;

    const metrics = {
      total_keywords: totalKeywords,
      active_keywords: activeKeywords,
      match_type_count: matchCount,
      match_type_cost_distribution: {
        exact_pct: Math.round(exactCostPct * 10) / 10,
        phrase_pct: Math.round(totalCost > 0 ? (matchCost.phrase / totalCost) * 100 * 10 : 0) / 10,
        broad_pct: Math.round(broadCostPct * 10) / 10,
      },
      match_type_conversions: matchConv,
      broad_keyword_pct: Math.round(broadPct * 10) / 10,
      broad_cost_share_pct: Math.round(broadCostPct * 10) / 10,
      exact_cost_share_pct: Math.round(exactCostPct * 10) / 10,
      analyzer_config: config,
    };

    const sample = rows
      .filter((r) => (toNum(r['cost']) ?? 0) > 0)
      .sort((a, b) => (toNum(b['cost']) ?? 0) - (toNum(a['cost']) ?? 0))
      .slice(0, 20)
      .map((r) => ({
        keyword: toStr(r['keyword']).slice(0, 50),
        match: toStr(r['match_type']),
        cost: toNum(r['cost']),
        conversions: toNum(r['conversions']),
        ctr: toNum(r['ctr']),
      }));

    return runWithAgent(
      'ws06', this.workstreamName,
      'Evaluar la distribución de tipos de concordancia y su impacto en relevancia, control de tráfico y eficiencia de presupuesto.',
      'Identificar exceso de concordancia amplia, oportunidades de consolidar hacia exact/phrase en keywords de alto rendimiento, y riesgo de tráfico irrelevante.',
      ctx, metrics, sample as unknown as Record<string, unknown>[],
    );
  },
};
