import { skipIfMissing, runWithAgent, loadConfig, toNum, toStr, pct } from './_base';
import type { AnalyzerContext, AnalyzerResult, WorkstreamAnalyzer } from '../types/analyzer.types';

export const ws10AdCopyAnalyzer: WorkstreamAnalyzer = {
  workstreamId: 'ws10',
  workstreamName: 'Ad Copy & Creative Quality',
  requiredFiles: ['ads'],

  async analyze(ctx: AnalyzerContext): Promise<AnalyzerResult> {
    const skip = skipIfMissing(ctx, 'ws10', this.workstreamName, 'ads');
    if (skip) return skip;

    const config = await loadConfig('ws10', {
      weak_ad_strength_threshold: 50,
      min_rsa_pct: 80,
      disapproved_warning_pct: 5,
      min_ads_per_group: 2,
    });

    const rows = ctx.files.ads!.rows;

    const adTypeCount: Record<string, number> = {};
    const strengthDist: Record<string, number> = {};
    let disapprovedAds = 0;
    let rsaCount = 0;
    let etaCount = 0;

    const adsPerGroup: Record<string, number> = {};

    for (const row of rows) {
      const type = toStr(row['ad_type']).toLowerCase();
      const strength = toStr(row['ad_strength']) || 'Unknown';
      const status = toStr(row['ad_status']).toLowerCase();
      const group = toStr(row['ad_group_name']);

      adTypeCount[toStr(row['ad_type']) || 'Unknown'] = (adTypeCount[toStr(row['ad_type'])] ?? 0) + 1;
      strengthDist[strength] = (strengthDist[strength] ?? 0) + 1;

      if (type.includes('responsive') || type.includes('rsa')) rsaCount++;
      if (type.includes('expanded') || type.includes('eta')) etaCount++;
      if (status.includes('disap') || status.includes('rechaz')) disapprovedAds++;

      if (group) adsPerGroup[group] = (adsPerGroup[group] ?? 0) + 1;
    }

    const totalAds = rows.length;
    const groupsWithSingleAd = Object.values(adsPerGroup).filter((c) => c === 1).length;
    const rsaPct = pct(rsaCount, totalAds);

    // Ad strength distribution
    const poorStrength = (strengthDist['Poor'] ?? 0) + (strengthDist['Average'] ?? 0);
    const goodStrength = (strengthDist['Good'] ?? 0) + (strengthDist['Excellent'] ?? 0) + (strengthDist['Excelente'] ?? 0);

    const metrics = {
      total_ads: totalAds,
      rsa_count: rsaCount,
      rsa_pct: Math.round(rsaPct * 10) / 10,
      eta_count: etaCount,
      disapproved_ads: disapprovedAds,
      disapproved_pct: Math.round(pct(disapprovedAds, totalAds) * 10) / 10,
      ad_type_distribution: adTypeCount,
      ad_strength_distribution: strengthDist,
      poor_strength_ads: poorStrength,
      good_strength_ads: goodStrength,
      ad_groups_single_ad: groupsWithSingleAd,
      unique_ad_groups: Object.keys(adsPerGroup).length,
      analyzer_config: config,
    };

    const sample = rows
      .filter((r) => (toNum(r['impressions']) ?? 0) > 0 || toStr(r['ad_strength']))
      .slice(0, 10)
      .map((r) => ({
        headline1: toStr(r['headline_1']).slice(0, 30),
        headline2: toStr(r['headline_2']).slice(0, 30),
        description: toStr(r['description_1']).slice(0, 60),
        strength: toStr(r['ad_strength']),
        type: toStr(r['ad_type']),
        ctr: toNum(r['ctr']),
      }));

    return runWithAgent(
      'ws10', this.workstreamName,
      'Evaluar la calidad y diversidad del ad copy: uso de RSA vs ETA, ad strength, variedad de mensajes, y alineación con intención de búsqueda.',
      'Identificar ad groups con copy débil, oportunidades de mejorar el Ad Strength, y anuncios desaprobados que reducen la cobertura.',
      ctx, metrics, sample as unknown as Record<string, unknown>[],
    );
  },
};
