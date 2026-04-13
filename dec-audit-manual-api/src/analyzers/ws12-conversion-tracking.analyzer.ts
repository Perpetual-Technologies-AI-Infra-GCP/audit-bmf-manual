import { skipIfMissing, runWithAgent, loadConfig, toNum, toStr } from './_base';
import type { AnalyzerContext, AnalyzerResult, WorkstreamAnalyzer } from '../types/analyzer.types';

export const ws12ConversionTrackingAnalyzer: WorkstreamAnalyzer = {
  workstreamId: 'ws12',
  workstreamName: 'Conversion Tracking & Attribution',
  requiredFiles: ['conversionActions'],

  async analyze(ctx: AnalyzerContext): Promise<AnalyzerResult> {
    const skip = skipIfMissing(ctx, 'ws12', this.workstreamName, 'conversionActions');
    if (skip) return skip;

    const config = await loadConfig('ws12', {
      last_click_warning_pct: 80,
      require_data_driven: true,
      require_value_tracking: false,
      max_conversion_actions: 20,
    });

    const rows = ctx.files.conversionActions!.rows;

    const categoryCount: Record<string, number> = {};
    const attributionModels: Record<string, number> = {};
    const countingMethods: Record<string, number> = {};
    let lastClickCount = 0;
    let dataDriverCount = 0;
    let hasValueTracking = false;

    for (const row of rows) {
      const category = toStr(row['category']) || 'Unknown';
      const attribution = toStr(row['attribution_model']) || 'Unknown';
      const counting = toStr(row['counting']) || 'Unknown';
      const value = toNum(row['value']) ?? 0;

      categoryCount[category] = (categoryCount[category] ?? 0) + 1;
      attributionModels[attribution] = (attributionModels[attribution] ?? 0) + 1;
      countingMethods[counting] = (countingMethods[counting] ?? 0) + 1;

      if (attribution.toLowerCase().includes('last click') || attribution.toLowerCase().includes('último clic')) lastClickCount++;
      if (attribution.toLowerCase().includes('data') || attribution.toLowerCase().includes('datos')) dataDriverCount++;
      if (value > 0) hasValueTracking = true;
    }

    const totalActions = rows.length;
    const lastClickPct = totalActions > 0 ? (lastClickCount / totalActions) * 100 : 0;

    // Key conversion types
    const hasPurchase = Object.keys(categoryCount).some((k) => k.toLowerCase().includes('purchase') || k.toLowerCase().includes('compra'));
    const hasLead = Object.keys(categoryCount).some((k) => k.toLowerCase().includes('lead') || k.toLowerCase().includes('formulario'));
    const hasPageView = Object.keys(categoryCount).some((k) => k.toLowerCase().includes('page') || k.toLowerCase().includes('página'));
    const hasMicroConv = hasPageView;

    const metrics = {
      total_conversion_actions: totalActions,
      category_distribution: categoryCount,
      attribution_model_distribution: attributionModels,
      counting_method_distribution: countingMethods,
      last_click_attribution_pct: Math.round(lastClickPct * 10) / 10,
      data_driven_attribution_count: dataDriverCount,
      has_purchase_tracking: hasPurchase,
      has_lead_tracking: hasLead,
      has_value_tracking: hasValueTracking,
      has_micro_conversions: hasMicroConv,
      using_last_click_only: dataDriverCount === 0 && lastClickCount === totalActions,
      analyzer_config: config,
    };

    const sample = rows.slice(0, 20).map((r) => ({
      name: toStr(r['conversion_name']).slice(0, 60),
      category: toStr(r['category']),
      attribution: toStr(r['attribution_model']),
      counting: toStr(r['counting']),
      window: toStr(r['lookback_window']),
      value: toNum(r['value']),
    }));

    return runWithAgent(
      'ws12', this.workstreamName,
      'Evaluar la configuración de conversiones: tipos rastreados, modelos de atribución, ventanas de conversión, y alineación con objetivos de negocio reales.',
      'Detectar exceso de last-click attribution, ausencia de conversiones de valor, micro-conversiones faltantes, y recomendar migración a Data-Driven Attribution.',
      ctx, metrics, sample as unknown as Record<string, unknown>[],
    );
  },
};
