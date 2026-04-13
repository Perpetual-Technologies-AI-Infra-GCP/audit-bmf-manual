import { skipIfMissing, runWithAgent, loadConfig, toNum, toStr, pct, isActiveCampaign } from './_base';
import type { AnalyzerContext, AnalyzerResult, WorkstreamAnalyzer } from '../types/analyzer.types';

export const ws02BudgetDistributionAnalyzer: WorkstreamAnalyzer = {
  workstreamId: 'ws02',
  workstreamName: 'Budget Distribution & Eficiencia',
  requiredFiles: ['campaigns'],

  async analyze(ctx: AnalyzerContext): Promise<AnalyzerResult> {
    const skip = skipIfMissing(ctx, 'ws02', this.workstreamName, 'campaigns');
    if (skip) return skip;

    const config = await loadConfig('ws02', {
      budget_limited_lost_is_threshold: 15,
      concentration_threshold: 60,
      underfunded_pct: 5,
      overfunded_pct: 20,
    });

    const rows = ctx.files.campaigns!.rows.filter(isActiveCampaign);

    const campaignData = rows.map((r) => ({
      name: toStr(r['campaign_name']),
      type: toStr(r['campaign_type']),
      budget: toNum(r['budget']) ?? 0,
      cost: toNum(r['cost']) ?? 0,
      impressions: toNum(r['impressions']) ?? 0,
      clicks: toNum(r['clicks']) ?? 0,
      conversions: toNum(r['conversions']) ?? 0,
      lostIsBudget: toNum(r['lost_is_budget']) ?? 0,
      lostIsRank: toNum(r['lost_is_rank']) ?? 0,
      searchImprShare: toNum(r['search_impr_share']) ?? 0,
    }));

    const totalBudget = campaignData.reduce((s, c) => s + c.budget, 0);
    const totalCost = campaignData.reduce((s, c) => s + c.cost, 0);
    const totalConversions = campaignData.reduce((s, c) => s + c.conversions, 0);

    // Budget utilization
    const utilization = totalBudget > 0 ? (totalCost / totalBudget) * 100 : 0;

    // Campaigns losing IS due to budget
    const budgetLimited = campaignData.filter((c) => c.lostIsBudget > config.budget_limited_lost_is_threshold);
    const budgetLimitedPct = pct(budgetLimited.length, campaignData.length);

    // Budget vs conversion share comparison
    const byConvEfficiency = campaignData
      .filter((c) => c.cost > 0 && c.conversions > 0)
      .map((c) => ({
        name: c.name.slice(0, 40),
        budget_share: totalBudget > 0 ? (c.budget / totalBudget) * 100 : 0,
        conversion_share: totalConversions > 0 ? (c.conversions / totalConversions) * 100 : 0,
        cpa: c.cost / c.conversions,
      }))
      .sort((a, b) => a.cpa - b.cpa);

    const avgLostIsBudget = campaignData.length > 0
      ? campaignData.reduce((s, c) => s + c.lostIsBudget, 0) / campaignData.length
      : 0;

    const metrics = {
      total_budget: Math.round(totalBudget * 100) / 100,
      total_cost: Math.round(totalCost * 100) / 100,
      budget_utilization_pct: Math.round(utilization * 10) / 10,
      campaigns_budget_limited: budgetLimited.length,
      campaigns_budget_limited_pct: Math.round(budgetLimitedPct * 10) / 10,
      avg_lost_is_budget_pct: Math.round(avgLostIsBudget * 10) / 10,
      top_campaigns_by_efficiency: byConvEfficiency.slice(0, 5),
      bottom_campaigns_by_efficiency: byConvEfficiency.slice(-5).reverse(),
      budget_concentration_gini: computeGini(campaignData.map((c) => c.budget)),
      analyzer_config: config,
    };

    return runWithAgent(
      'ws02', this.workstreamName,
      'Evaluar si el presupuesto está distribuido eficientemente entre campañas según su aporte a conversiones y si hay campañas limitadas por presupuesto con potencial.',
      'Identificar oportunidades de redistribución presupuestaria para maximizar conversiones y ROAS.',
      ctx, metrics, byConvEfficiency.slice(0, 15) as unknown as Record<string, unknown>[],
    );
  },
};

function computeGini(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const n = sorted.length;
  const sum = sorted.reduce((a, b) => a + b, 0);
  if (sum === 0) return 0;
  let numerator = 0;
  for (let i = 0; i < n; i++) {
    numerator += (2 * (i + 1) - n - 1) * sorted[i];
  }
  return Math.round((numerator / (n * sum)) * 100) / 100;
}
