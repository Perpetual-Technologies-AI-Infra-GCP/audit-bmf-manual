import { skipIfMissing, runWithAgent, loadConfig, toNum, toStr } from './_base';
import type { AnalyzerContext, AnalyzerResult, WorkstreamAnalyzer } from '../types/analyzer.types';

export const ws05AudienceStrategyAnalyzer: WorkstreamAnalyzer = {
  workstreamId: 'ws05',
  workstreamName: 'Audience Strategy & Segmentación',
  requiredFiles: ['audienceSegments'],

  async analyze(ctx: AnalyzerContext): Promise<AnalyzerResult> {
    const skip = skipIfMissing(ctx, 'ws05', this.workstreamName, 'audienceSegments');
    if (skip) return skip;

    const config = await loadConfig('ws05', {
      min_audience_types: 3,
      require_rlsa: true,
      require_in_market: true,
      observation_mode_warning: true,
    });

    const rows = ctx.files.audienceSegments!.rows;

    const typeCount: Record<string, number> = {};
    let observationCount = 0;
    let targetingCount = 0;
    let totalAudiences = rows.length;

    for (const row of rows) {
      const type = toStr(row['audience_type']) || toStr(row['segment_type']) || 'Unknown';
      typeCount[type] = (typeCount[type] ?? 0) + 1;

      const mode = toStr(row['targeting_setting']).toLowerCase();
      if (mode.includes('observ')) observationCount++;
      if (mode.includes('target')) targetingCount++;
    }

    // RLSA presence
    const hasRlsa = Object.keys(typeCount).some((t) =>
      t.toLowerCase().includes('remarketing') || t.toLowerCase().includes('customer') || t.toLowerCase().includes('rlsa'),
    );

    // In-market audiences
    const hasInMarket = Object.keys(typeCount).some((t) => t.toLowerCase().includes('in-market') || t.toLowerCase().includes('mercado'));

    // Custom intent
    const hasCustomIntent = Object.keys(typeCount).some((t) => t.toLowerCase().includes('custom') || t.toLowerCase().includes('personaliz'));

    const metrics = {
      total_audience_segments: totalAudiences,
      observation_mode_count: observationCount,
      targeting_mode_count: targetingCount,
      audience_type_distribution: typeCount,
      has_rlsa: hasRlsa,
      has_in_market: hasInMarket,
      has_custom_intent: hasCustomIntent,
      unique_audience_types: Object.keys(typeCount).length,
      analyzer_config: config,
    };

    const sample = rows.slice(0, 15).map((r) => ({
      type: toStr(r['audience_type']) || toStr(r['segment_type']),
      targeting: toStr(r['targeting_setting']),
      clicks: toNum(r['clicks']),
      conversions: toNum(r['conversions']),
    }));

    return runWithAgent(
      'ws05', this.workstreamName,
      'Evaluar la estrategia de audiencias: segmentación por intención, remarketing, audiencias similares, y uso de datos propios (first-party data).',
      'Identificar gaps en la estrategia de audiencias, oportunidades de segmentación más granular, y optimización de bid adjustments por audiencia.',
      ctx, metrics, sample as unknown as Record<string, unknown>[],
    );
  },
};
