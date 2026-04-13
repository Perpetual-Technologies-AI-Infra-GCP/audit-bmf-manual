import { agentService } from '../services/agent.service';
import { queryOne } from '../db/pool';
import type {
  AnalyzerContext,
  AnalyzerResult,
  AnalyzerMetrics,
  AnalyzerOutput,
  WorkstreamAnalyzer,
} from '../types/analyzer.types';
import { toNum, toStr } from '../services/file-parser.service';

export { toNum, toStr };

export function hasFiles(ctx: AnalyzerContext, ...keys: string[]): boolean {
  const files = ctx.files as Record<string, unknown>;
  return keys.every((k) => files[k] !== undefined);
}

export function skipIfMissing(
  ctx: AnalyzerContext,
  workstreamId: string,
  workstreamName: string,
  ...requiredKeys: string[]
): AnalyzerResult | null {
  const missing = requiredKeys.filter((k) => !(ctx.files as Record<string, unknown>)[k]);
  if (missing.length > 0) {
    return {
      workstreamId,
      workstreamName,
      skipped: true,
      skippedReason: `Archivos requeridos no cargados: ${missing.join(', ')}`,
    };
  }
  return null;
}

export async function runWithAgent(
  workstreamId: string,
  workstreamName: string,
  criterion: string,
  objective: string,
  ctx: AnalyzerContext,
  metrics: AnalyzerMetrics,
  sampleData?: Record<string, unknown>[],
): Promise<AnalyzerOutput> {
  const startMs = Date.now();

  const { output, tokensUsed } = await agentService.evaluateWorkstream(
    {
      workstreamId,
      workstreamName,
      criterion,
      objective,
      clientContext: {
        clientName: ctx.audit.clientName,
        industry: ctx.audit.industry,
        businessObjective: ctx.audit.businessObjective,
        conversionObjective: ctx.audit.conversionObjective,
      },
      metrics,
      sampleData,
    },
    ctx.audit.id,
    ctx.workstreamNumber,
  );

  return {
    workstreamId,
    workstreamName,
    score: output.score,
    maxScore: 5,
    severity: output.severity,
    summary: output.summary,
    findings: output.findings,
    recommendations: output.recommendations,
    metrics: {
      ...metrics,
      ...(output.current_state ?? output.currentState ? { currentState: output.current_state ?? output.currentState } : {}),
      ...(output.target_state ?? output.targetState ? { targetState: output.target_state ?? output.targetState } : {}),
    },
    tokensUsed,
    durationMs: Date.now() - startMs,
    skipped: false,
  };
}

/**
 * Returns true for active ("Habilitada"/"Enabled") and paused ("Detenida"/"Paused") campaigns.
 * Filters out removed/quitada campaigns which should never count in metrics.
 */
export function isActiveCampaign(row: Record<string, unknown>): boolean {
  const status = toStr(row['campaign_status']).toLowerCase();
  if (!status) return true; // no status field → include by default
  // Exclude "Quitada" / "Removed"
  return !status.includes('quitad') && !status.includes('remov');
}

export function avg(nums: (number | null)[]): number | null {
  const valid = nums.filter((n): n is number => n !== null);
  return valid.length > 0 ? valid.reduce((a, b) => a + b, 0) / valid.length : null;
}

export function pct(count: number, total: number): number {
  return total > 0 ? (count / total) * 100 : 0;
}

export function top<T>(arr: T[], n: number): T[] {
  return arr.slice(0, n);
}

/**
 * Load analyzer config from DB, merging with provided defaults.
 * If no custom config exists in DB, returns defaults unchanged.
 */
export async function loadConfig<T extends Record<string, unknown>>(
  workstreamId: string,
  defaults: T,
): Promise<T> {
  try {
    const row = await queryOne<{ config: Partial<T> }>(
      'SELECT config FROM analyzer_configs WHERE workstream_id = $1',
      [workstreamId],
    );
    if (row?.config && Object.keys(row.config).length > 0) {
      return { ...defaults, ...row.config };
    }
  } catch {
    // DB unavailable — use defaults silently
  }
  return defaults;
}
