import { skipIfMissing, runWithAgent, loadConfig, toNum, toStr, avg, pct, isActiveCampaign } from './_base';
import type { AnalyzerContext, AnalyzerResult, WorkstreamAnalyzer } from '../types/analyzer.types';

export const ws01ChannelRolesAnalyzer: WorkstreamAnalyzer = {
  workstreamId: 'ws01',
  workstreamName: 'Channel Roles & Campaign Objetivos',
  requiredFiles: ['campaigns'],

  async analyze(ctx: AnalyzerContext): Promise<AnalyzerResult> {
    const skip = skipIfMissing(ctx, 'ws01', this.workstreamName, 'campaigns');
    if (skip) return skip;

    const config = await loadConfig('ws01', {
      fragmented_threshold: 30,
      budget_concentration_warning_pct: 60,
      micro_campaign_spend_threshold: 100,
    });

    const rows = ctx.files.campaigns!.rows.filter(isActiveCampaign);

    // Campaign type distribution
    const typeCount: Record<string, number> = {};
    let totalImpressions = 0;
    let totalClicks = 0;
    let totalCost = 0;
    let totalConversions = 0;

    for (const row of rows) {
      const type = toStr(row['campaign_type']) || 'Unknown';
      typeCount[type] = (typeCount[type] ?? 0) + 1;

      totalImpressions += toNum(row['impressions']) ?? 0;
      totalClicks += toNum(row['clicks']) ?? 0;
      totalCost += toNum(row['cost']) ?? 0;
      totalConversions += toNum(row['conversions']) ?? 0;
    }

    const totalCampaigns = rows.length;
    const uniqueTypes = Object.keys(typeCount).length;

    // Budget concentration
    const budgets = rows.map((r) => toNum(r['budget'])).filter((n): n is number => n !== null);
    const totalBudget = budgets.reduce((a, b) => a + b, 0);
    const topBudget = budgets.sort((a, b) => b - a).slice(0, 3).reduce((a, b) => a + b, 0);
    const budgetConcentration = totalBudget > 0 ? (topBudget / totalBudget) * 100 : 0;

    const metrics = {
      total_campaigns: totalCampaigns,
      unique_campaign_types: uniqueTypes,
      campaign_type_distribution: typeCount,
      total_impressions: totalImpressions,
      total_clicks: totalClicks,
      total_cost: Math.round(totalCost * 100) / 100,
      total_conversions: totalConversions,
      overall_ctr: totalImpressions > 0 ? (totalClicks / totalImpressions) * 100 : 0,
      budget_concentration_top3_pct: Math.round(budgetConcentration * 10) / 10,
      has_search: !!typeCount['Search'] || !!typeCount['Búsqueda'],
      has_display: !!typeCount['Display'],
      has_shopping: !!typeCount['Shopping'],
      has_pmax: !!typeCount['Performance Max'],
      has_video: !!typeCount['Video'],
      analyzer_config: config,
    };

    const sample = rows.slice(0, 10).map((r) => ({
      campaign: toStr(r['campaign_name']).slice(0, 50),
      type: toStr(r['campaign_type']),
      budget: toNum(r['budget']),
      impressions: toNum(r['impressions']),
      conversions: toNum(r['conversions']),
    }));

    return runWithAgent(
      'ws01', this.workstreamName,
      'Verificar que cada campaña tenga un rol claro (captación, consideración, conversión, retención) y que los tipos de campaña estén alineados con los objetivos de negocio.',
      'Evaluar si la estructura de tipos de campaña es coherente con los objetivos de conversión y si existe diversificación estratégica o solapamiento.',
      ctx, metrics, sample,
    );
  },
};
