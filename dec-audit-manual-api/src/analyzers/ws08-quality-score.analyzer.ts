import { skipIfMissing, runWithAgent, loadConfig, toNum, toStr, avg, pct } from './_base';
import type { AnalyzerContext, AnalyzerResult, WorkstreamAnalyzer } from '../types/analyzer.types';

export const ws08QualityScoreAnalyzer: WorkstreamAnalyzer = {
  workstreamId: 'ws08',
  workstreamName: 'Quality Score & Relevancia',
  requiredFiles: ['keywords'],

  async analyze(ctx: AnalyzerContext): Promise<AnalyzerResult> {
    const skip = skipIfMissing(ctx, 'ws08', this.workstreamName, 'keywords');
    if (skip) return skip;

    const config = await loadConfig('ws08', {
      low_qs_threshold: 5,
      low_qs_min_cost: 10,
      critical_qs_threshold: 3,
    });

    const rows = ctx.files.keywords!.rows;

    const qsValues: number[] = [];
    const qsDist: Record<string, number> = { '1-3': 0, '4-6': 0, '7-8': 0, '9-10': 0, 'NA': 0 };
    const lowQsHighCost: Record<string, unknown>[] = [];

    for (const row of rows) {
      const qs = toNum(row['quality_score']);
      const cost = toNum(row['cost']) ?? 0;

      if (qs !== null) {
        qsValues.push(qs);
        if (qs <= 3) qsDist['1-3']++;
        else if (qs <= 6) qsDist['4-6']++;
        else if (qs <= 8) qsDist['7-8']++;
        else qsDist['9-10']++;

        if (qs <= config.low_qs_threshold && cost > config.low_qs_min_cost) {
          lowQsHighCost.push({
            keyword: toStr(row['keyword']).slice(0, 60),
            qs,
            cost,
            expected_ctr: toStr(row['expected_ctr']),
            ad_relevance: toStr(row['ad_relevance']),
            landing_page_exp: toStr(row['landing_page_exp']),
          });
        }
      } else {
        qsDist['NA']++;
      }
    }

    const avgQs = avg(qsValues.length > 0 ? qsValues : [null]);
    lowQsHighCost.sort((a, b) => (b['cost'] as number) - (a['cost'] as number));

    const totalWithQs = qsValues.length;
    const lowQsPct = totalWithQs > 0 ? ((qsDist['1-3'] + qsDist['4-6']) / totalWithQs) * 100 : 0;

    const metrics = {
      total_keywords: rows.length,
      keywords_with_qs: totalWithQs,
      avg_quality_score: avgQs !== null ? Math.round(avgQs * 10) / 10 : null,
      qs_distribution: qsDist,
      low_qs_pct: Math.round(lowQsPct * 10) / 10,
      low_qs_high_cost_keywords: lowQsHighCost.length,
      top_low_qs_keywords: lowQsHighCost.slice(0, 10),
      analyzer_config: config,
    };

    return runWithAgent(
      'ws08', this.workstreamName,
      'Evaluar el Quality Score promedio y distribución, identificando keywords con QS bajo que generan mayor gasto y deterioran la eficiencia de la cuenta.',
      'Detectar patrones de bajo QS por componente (CTR esperado, relevancia del anuncio, experiencia de página destino) y priorizar optimizaciones.',
      ctx, metrics,
      lowQsHighCost.slice(0, 20),
    );
  },
};
