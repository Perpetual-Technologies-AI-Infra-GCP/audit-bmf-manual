import { skipIfMissing, runWithAgent, loadConfig, toNum, toStr, isActiveCampaign } from './_base';
import type { AnalyzerContext, AnalyzerResult, WorkstreamAnalyzer } from '../types/analyzer.types';

export const ws04BidStrategyAnalyzer: WorkstreamAnalyzer = {
  workstreamId: 'ws04',
  workstreamName: 'Estrategia de Pujas & Smart Bidding',
  requiredFiles: ['campaigns'],

  async analyze(ctx: AnalyzerContext): Promise<AnalyzerResult> {
    const skip = skipIfMissing(ctx, 'ws04', this.workstreamName, 'campaigns');
    if (skip) return skip;

    const config = await loadConfig('ws04', {
      min_conversions_for_smart_bidding: 30,
      smart_bidding_warning_pct: 50,
    });

    const rows = ctx.files.campaigns!.rows.filter(isActiveCampaign);

    const stratCount: Record<string, number> = {};
    let smartBiddingCount = 0;
    let manualCount = 0;

    const smartKeywords = ['target cpa', 'target roas', 'maximize conversions', 'maximize conversion value', 'tCPA', 'tROAS', 'max conv'];

    for (const row of rows) {
      const strat = toStr(row['bid_strategy']) || toStr(row['campaign_type']) || 'Unknown';
      stratCount[strat] = (stratCount[strat] ?? 0) + 1;

      const isSmartBidding = smartKeywords.some((k) => strat.toLowerCase().includes(k.toLowerCase()));
      const isManual = strat.toLowerCase().includes('manual') || strat.toLowerCase().includes('cpc manual');

      if (isSmartBidding) smartBiddingCount++;
      else if (isManual) manualCount++;
    }

    const total = rows.length;
    const smartBiddingPct = total > 0 ? (smartBiddingCount / total) * 100 : 0;

    // Campaigns with manual bidding and good conversion volume (should migrate)
    const manualHighConvCampaigns = rows
      .filter((r) => {
        const strat = toStr(r['bid_strategy']).toLowerCase();
        const isManual = strat.includes('manual');
        const conv = toNum(r['conversions']) ?? 0;
        return isManual && conv >= config.min_conversions_for_smart_bidding;
      })
      .map((r) => ({
        name: toStr(r['campaign_name']).slice(0, 50),
        conversions: toNum(r['conversions']),
        strategy: toStr(r['bid_strategy']),
      }));

    // Target CPA/ROAS alignment
    const withTargetCpa = rows.filter((r) => toNum(r['target_cpa']) !== null).length;
    const withTargetRoas = rows.filter((r) => toNum(r['target_roas']) !== null).length;

    const metrics = {
      total_campaigns: total,
      smart_bidding_campaigns: smartBiddingCount,
      smart_bidding_pct: Math.round(smartBiddingPct * 10) / 10,
      manual_bidding_campaigns: manualCount,
      bid_strategy_distribution: stratCount,
      campaigns_with_target_cpa: withTargetCpa,
      campaigns_with_target_roas: withTargetRoas,
      manual_campaigns_with_30plus_conversions: manualHighConvCampaigns.length,
      analyzer_config: config,
    };

    return runWithAgent(
      'ws04', this.workstreamName,
      'Evaluar si las estrategias de puja están alineadas con los objetivos de conversión y si se está aprovechando correctamente el Smart Bidding de Google.',
      'Identificar campañas que deberían migrar a Smart Bidding, verificar targets realistas de CPA/ROAS, y detectar configuraciones de puja ineficientes.',
      ctx, metrics,
      manualHighConvCampaigns as unknown as Record<string, unknown>[],
    );
  },
};
