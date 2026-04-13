import { skipIfMissing, runWithAgent, loadConfig, toNum, toStr, isActiveCampaign } from './_base';
import type { AnalyzerContext, AnalyzerResult, WorkstreamAnalyzer } from '../types/analyzer.types';

export const ws14PerformanceTrendsAnalyzer: WorkstreamAnalyzer = {
  workstreamId: 'ws14',
  workstreamName: 'Performance Trends & KPIs Globales',
  requiredFiles: ['campaigns'],

  async analyze(ctx: AnalyzerContext): Promise<AnalyzerResult> {
    const skip = skipIfMissing(ctx, 'ws14', this.workstreamName, 'campaigns');
    if (skip) return skip;

    const config = await loadConfig('ws14', {
      high_lost_is_threshold: 30,
      min_cost_for_is_analysis: 0,
      cpa_variance_warning_pct: 50,
    });

    const rows = ctx.files.campaigns!.rows.filter(isActiveCampaign);

    let totalImpressions = 0;
    let totalClicks = 0;
    let totalCost = 0;
    let totalConversions = 0;
    let totalConvValue = 0;
    let totalSearchImprShare = 0;
    let campaignsWithImprShare = 0;

    const highLostIsCampaigns: Record<string, unknown>[] = [];

    for (const row of rows) {
      const impr = toNum(row['impressions']) ?? 0;
      const clicks = toNum(row['clicks']) ?? 0;
      const cost = toNum(row['cost']) ?? 0;
      const conv = toNum(row['conversions']) ?? 0;
      const convVal = toNum(row['roas']) ? (toNum(row['roas']) ?? 0) * cost : 0;
      const imprShare = toNum(row['search_impr_share']);
      const lostBudget = toNum(row['lost_is_budget']) ?? 0;
      const lostRank = toNum(row['lost_is_rank']) ?? 0;

      totalImpressions += impr;
      totalClicks += clicks;
      totalCost += cost;
      totalConversions += conv;
      totalConvValue += convVal;

      if (imprShare !== null) {
        totalSearchImprShare += imprShare;
        campaignsWithImprShare++;
      }

      if ((lostBudget + lostRank) > config.high_lost_is_threshold && cost > 0) {
        highLostIsCampaigns.push({
          campaign: toStr(row['campaign_name']).slice(0, 50),
          cost,
          lost_is_budget: lostBudget,
          lost_is_rank: lostRank,
          impressions: impr,
        });
      }
    }

    const overallCtr = totalImpressions > 0 ? (totalClicks / totalImpressions) * 100 : 0;
    const avgCpc = totalClicks > 0 ? totalCost / totalClicks : 0;
    const convRate = totalClicks > 0 ? (totalConversions / totalClicks) * 100 : 0;
    const cpa = totalConversions > 0 ? totalCost / totalConversions : 0;
    const roas = totalCost > 0 ? totalConvValue / totalCost : 0;
    const avgImprShare = campaignsWithImprShare > 0 ? totalSearchImprShare / campaignsWithImprShare : 0;

    highLostIsCampaigns.sort((a, b) => ((b['lost_is_budget'] as number) + (b['lost_is_rank'] as number)) - ((a['lost_is_budget'] as number) + (a['lost_is_rank'] as number)));

    const metrics = {
      total_impressions: totalImpressions,
      total_clicks: totalClicks,
      total_cost: Math.round(totalCost * 100) / 100,
      total_conversions: totalConversions,
      overall_ctr_pct: Math.round(overallCtr * 100) / 100,
      avg_cpc: Math.round(avgCpc * 100) / 100,
      conversion_rate_pct: Math.round(convRate * 100) / 100,
      cpa: Math.round(cpa * 100) / 100,
      roas: Math.round(roas * 100) / 100,
      avg_search_impression_share_pct: Math.round(avgImprShare * 10) / 10,
      campaigns_with_high_lost_is: highLostIsCampaigns.length,
      top_campaigns_losing_is: highLostIsCampaigns.slice(0, 5),
      analyzer_config: config,
    };

    const sample = rows
      .filter((r) => (toNum(r['impressions']) ?? 0) > 0)
      .sort((a, b) => (toNum(b['cost']) ?? 0) - (toNum(a['cost']) ?? 0))
      .slice(0, 15)
      .map((r) => ({
        campaign: toStr(r['campaign_name']).slice(0, 50),
        cost: toNum(r['cost']),
        conversions: toNum(r['conversions']),
        ctr: toNum(r['ctr']),
        conv_rate: toNum(r['conversion_rate']),
        search_is: toNum(r['search_impr_share']),
      }));

    return runWithAgent(
      'ws14', this.workstreamName,
      'Evaluar los KPIs globales de la cuenta: CTR, CPC promedio, tasa de conversión, CPA, ROAS, y Share of Voice (Impression Share).',
      'Identificar desviaciones respecto a benchmarks de la industria, tendencias preocupantes en KPIs clave, y oportunidades de crecimiento en Share of Voice.',
      ctx, metrics, sample as unknown as Record<string, unknown>[],
    );
  },
};
