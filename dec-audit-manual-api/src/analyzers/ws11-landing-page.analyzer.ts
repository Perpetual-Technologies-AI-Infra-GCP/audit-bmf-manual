import { skipIfMissing, runWithAgent, loadConfig, toNum, toStr } from './_base';
import type { AnalyzerContext, AnalyzerResult, WorkstreamAnalyzer } from '../types/analyzer.types';

export const ws11LandingPageAnalyzer: WorkstreamAnalyzer = {
  workstreamId: 'ws11',
  workstreamName: 'Landing Page Experience',
  requiredFiles: ['keywords'],

  async analyze(ctx: AnalyzerContext): Promise<AnalyzerResult> {
    const skip = skipIfMissing(ctx, 'ws11', this.workstreamName, 'keywords');
    if (skip) return skip;

    const config = await loadConfig('ws11', {
      below_avg_lp_warning_pct: 30,
      multiple_domains_flag: true,
    });

    const rows = ctx.files.keywords!.rows;

    const lpExpDist: Record<string, number> = {};
    const belowAvgCount: Record<string, number> = { lp: 0, ctr: 0, relevance: 0 };

    for (const row of rows) {
      const lpExp = toStr(row['landing_page_exp']) || toStr(row['post_click_quality_score']) || 'Unknown';
      lpExpDist[lpExp] = (lpExpDist[lpExp] ?? 0) + 1;

      const lp = lpExp.toLowerCase();
      if (lp.includes('below') || lp.includes('por debajo')) belowAvgCount.lp++;

      const adRel = toStr(row['ad_relevance']).toLowerCase();
      if (adRel.includes('below') || adRel.includes('por debajo')) belowAvgCount.relevance++;

      const expCtr = toStr(row['expected_ctr']).toLowerCase();
      if (expCtr.includes('below') || expCtr.includes('por debajo')) belowAvgCount.ctr++;
    }

    const totalKw = rows.length;
    const belowAvgLpPct = totalKw > 0 ? (belowAvgCount.lp / totalKw) * 100 : 0;

    // Unique final URLs to understand URL diversity
    const ads = ctx.files.ads?.rows ?? [];
    const uniqueUrls = new Set(ads.map((r) => toStr(r['final_url'])).filter(Boolean));
    const urlDomains = new Set(
      Array.from(uniqueUrls).map((url) => {
        try { return new URL(url).hostname; } catch { return url; }
      }),
    );

    const metrics = {
      total_keywords: totalKw,
      landing_page_exp_distribution: lpExpDist,
      below_avg_landing_page_count: belowAvgCount.lp,
      below_avg_landing_page_pct: Math.round(belowAvgLpPct * 10) / 10,
      below_avg_ad_relevance_count: belowAvgCount.relevance,
      below_avg_expected_ctr_count: belowAvgCount.ctr,
      unique_final_urls: uniqueUrls.size,
      unique_domains: urlDomains.size,
      multiple_domains: urlDomains.size > 1,
      analyzer_config: config,
    };

    const sample = rows
      .filter((r) => {
        const lp = toStr(r['landing_page_exp']).toLowerCase();
        return lp.includes('below') || lp.includes('por debajo');
      })
      .slice(0, 15)
      .map((r) => ({
        keyword: toStr(r['keyword']).slice(0, 50),
        landing_page_exp: toStr(r['landing_page_exp']),
        ad_relevance: toStr(r['ad_relevance']),
        expected_ctr: toStr(r['expected_ctr']),
        qs: toNum(r['quality_score']),
      }));

    return runWithAgent(
      'ws11', this.workstreamName,
      'Evaluar la experiencia de página de destino según los componentes del Quality Score y la coherencia entre keyword, anuncio y landing page.',
      'Identificar keywords con landing page experience "Below Average", URLs redundantes o no alineadas, y recomendar mejoras de relevancia y UX.',
      ctx, metrics, sample as unknown as Record<string, unknown>[],
    );
  },
};
