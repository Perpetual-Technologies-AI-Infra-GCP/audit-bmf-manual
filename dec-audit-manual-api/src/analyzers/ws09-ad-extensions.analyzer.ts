import { skipIfMissing, runWithAgent, loadConfig, toNum, toStr } from './_base';
import type { AnalyzerContext, AnalyzerResult, WorkstreamAnalyzer } from '../types/analyzer.types';

export const ws09AdExtensionsAnalyzer: WorkstreamAnalyzer = {
  workstreamId: 'ws09',
  workstreamName: 'Ad Extensions & Assets',
  requiredFiles: ['extensions'],

  async analyze(ctx: AnalyzerContext): Promise<AnalyzerResult> {
    const skip = skipIfMissing(ctx, 'ws09', this.workstreamName, 'extensions');
    if (skip) return skip;

    const config = await loadConfig('ws09', {
      required_extension_types: ['Sitelink', 'Callout', 'Call', 'Structured snippet', 'Price', 'Lead form', 'Image'],
      disapproved_warning_pct: 10,
    });

    const rows = ctx.files.extensions!.rows;

    const typeCount: Record<string, number> = {};
    const approvalStatus: Record<string, number> = {};

    for (const row of rows) {
      const type = toStr(row['extension_type']) || toStr(row['asset_type']) || 'Unknown';
      typeCount[type] = (typeCount[type] ?? 0) + 1;

      const approval = toStr(row['approval_status']).toLowerCase();
      if (approval) {
        approvalStatus[approval] = (approvalStatus[approval] ?? 0) + 1;
      }
    }

    const missingExtensions = config.required_extension_types.filter((ext) =>
      !Object.keys(typeCount).some((k) => k.toLowerCase().includes(ext.toLowerCase())),
    );

    const disapprovedCount = Object.entries(approvalStatus)
      .filter(([k]) => k.includes('disap') || k.includes('rechaz'))
      .reduce((sum, [, v]) => sum + v, 0);

    const totalExtensions = rows.length;
    const uniqueTypes = Object.keys(typeCount).length;

    const metrics = {
      total_extensions: totalExtensions,
      unique_extension_types: uniqueTypes,
      extension_type_distribution: typeCount,
      missing_key_extensions: missingExtensions,
      disapproved_extensions: disapprovedCount,
      disapproved_pct: totalExtensions > 0 ? Math.round((disapprovedCount / totalExtensions) * 100 * 10) / 10 : 0,
      approval_status_distribution: approvalStatus,
      coverage_score: Math.round(((config.required_extension_types.length - missingExtensions.length) / config.required_extension_types.length) * 100),
      analyzer_config: config,
    };

    const sample = rows.slice(0, 15).map((r) => ({
      type: toStr(r['extension_type']) || toStr(r['asset_type']),
      text: toStr(r['extension_text']).slice(0, 60),
      approval: toStr(r['approval_status']),
      clicks: toNum(r['clicks']),
    }));

    return runWithAgent(
      'ws09', this.workstreamName,
      'Evaluar la cobertura y calidad de extensiones de anuncio (assets), verificando que se usen todos los tipos relevantes y que estén aprobados.',
      'Identificar extensiones faltantes de alto impacto, assets rechazados que reducen el Ad Rank, y oportunidades para aumentar la superficie de los anuncios.',
      ctx, metrics, sample as unknown as Record<string, unknown>[],
    );
  },
};
