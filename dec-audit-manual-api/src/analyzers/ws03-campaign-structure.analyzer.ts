import { skipIfMissing, runWithAgent, loadConfig, toNum, toStr, isActiveCampaign } from './_base';
import type { AnalyzerContext, AnalyzerResult, WorkstreamAnalyzer } from '../types/analyzer.types';

export const ws03CampaignStructureAnalyzer: WorkstreamAnalyzer = {
  workstreamId: 'ws03',
  workstreamName: 'Estructura de Campañas & Ad Groups',
  requiredFiles: ['campaigns', 'adGroups'],

  async analyze(ctx: AnalyzerContext): Promise<AnalyzerResult> {
    const skip = skipIfMissing(ctx, 'ws03', this.workstreamName, 'campaigns', 'adGroups');
    if (skip) return skip;

    const config = await loadConfig('ws03', {
      max_ad_groups_per_campaign: 20,
      no_impressions_warning: true,
    });

    const allCampaigns = ctx.files.campaigns!.rows;
    const campaigns = allCampaigns.filter(isActiveCampaign); // exclude "Quitada"/"Removed"
    const adGroups = ctx.files.adGroups!.rows;

    // Build set of active campaign names to filter ad groups
    const activeCampaignNames = new Set(campaigns.map((c) => toStr(c['campaign'])));

    // Count ad groups per campaign (only for non-removed campaigns)
    const agByCampaign: Record<string, number> = {};
    for (const ag of adGroups) {
      const camp = toStr(ag['campaign']);
      if (!activeCampaignNames.size || activeCampaignNames.has(camp)) {
        agByCampaign[camp] = (agByCampaign[camp] ?? 0) + 1;
      }
    }

    const counts = Object.values(agByCampaign);
    const avgAgPerCampaign = counts.length > 0 ? counts.reduce((a, b) => a + b, 0) / counts.length : 0;
    const campaignsWithTooMany = counts.filter((c) => c > config.max_ad_groups_per_campaign).length;
    const campaignsWithOne = counts.filter((c) => c === 1).length;

    // Active vs paused (within non-removed campaigns)
    const activeCampaigns = campaigns.filter((c) => toStr(c['campaign_status']).toLowerCase().includes('activ') || toStr(c['campaign_status']).toLowerCase().includes('enabl')).length;
    const activeAdGroups = adGroups.filter((ag) => toStr(ag['status']).toLowerCase().includes('activ') || toStr(ag['status']).toLowerCase().includes('enabl')).length;

    // Ad groups with no impressions
    const agNoImpressions = adGroups.filter((ag) => (toNum(ag['impressions']) ?? 0) === 0).length;

    // Single ad group campaigns (SKAG-like)
    const skagCampaigns = campaignsWithOne;

    const metrics = {
      total_campaigns: campaigns.length, // excludes "Quitada"/"Removed"
      removed_campaigns_excluded: allCampaigns.length - campaigns.length,
      active_campaigns: activeCampaigns,
      paused_campaigns: campaigns.length - activeCampaigns,
      total_ad_groups: adGroups.length,
      active_ad_groups: activeAdGroups,
      avg_ad_groups_per_campaign: Math.round(avgAgPerCampaign * 10) / 10,
      campaigns_over_20_ad_groups: campaignsWithTooMany,
      campaigns_with_single_ad_group: skagCampaigns,
      ad_groups_no_impressions: agNoImpressions,
      ad_groups_no_impressions_pct: adGroups.length > 0 ? Math.round((agNoImpressions / adGroups.length) * 100 * 10) / 10 : 0,
      largest_campaign_ad_groups: Math.max(...counts, 0),
      smallest_campaign_ad_groups: Math.min(...counts, 0),
      analyzer_config: config,
    };

    const sample = Object.entries(agByCampaign)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 15)
      .map(([name, count]) => ({ campaign: name.slice(0, 50), ad_groups: count }));

    return runWithAgent(
      'ws03', this.workstreamName,
      'Evaluar si la estructura de campañas y grupos de anuncios sigue una lógica coherente, con granularidad apropiada y segmentación temática clara.',
      'Identificar problemas estructurales como campañas con demasiados o muy pocos grupos, grupos sin actividad, y oportunidades de consolidación o expansión.',
      ctx, metrics, sample as unknown as Record<string, unknown>[],
    );
  },
};
