import { query, queryOne } from '../db/pool';
import { fileParserService } from './file-parser.service';
import type { Audit } from '../types/audit.types';
import type { AnalyzerResult } from '../types/analyzer.types';

// Import all analyzers
import { ws01ChannelRolesAnalyzer } from '../analyzers/ws01-channel-roles.analyzer';
import { ws02BudgetDistributionAnalyzer } from '../analyzers/ws02-budget-distribution.analyzer';
import { ws03CampaignStructureAnalyzer } from '../analyzers/ws03-campaign-structure.analyzer';
import { ws04BidStrategyAnalyzer } from '../analyzers/ws04-bid-strategy.analyzer';
import { ws05AudienceStrategyAnalyzer } from '../analyzers/ws05-audience-strategy.analyzer';
import { ws06MatchTypesAnalyzer } from '../analyzers/ws06-match-types.analyzer';
import { ws07NegativeKeywordsAnalyzer } from '../analyzers/ws07-negative-keywords.analyzer';
import { ws08QualityScoreAnalyzer } from '../analyzers/ws08-quality-score.analyzer';
import { ws09AdExtensionsAnalyzer } from '../analyzers/ws09-ad-extensions.analyzer';
import { ws10AdCopyAnalyzer } from '../analyzers/ws10-ad-copy.analyzer';
import { ws11LandingPageAnalyzer } from '../analyzers/ws11-landing-page.analyzer';
import { ws12ConversionTrackingAnalyzer } from '../analyzers/ws12-conversion-tracking.analyzer';
import { ws13SearchTermsAnalyzer } from '../analyzers/ws13-search-terms.analyzer';
import { ws14PerformanceTrendsAnalyzer } from '../analyzers/ws14-performance-trends.analyzer';

const ANALYZERS = [
  ws01ChannelRolesAnalyzer,
  ws02BudgetDistributionAnalyzer,
  ws03CampaignStructureAnalyzer,
  ws04BidStrategyAnalyzer,
  ws05AudienceStrategyAnalyzer,
  ws06MatchTypesAnalyzer,
  ws07NegativeKeywordsAnalyzer,
  ws08QualityScoreAnalyzer,
  ws09AdExtensionsAnalyzer,
  ws10AdCopyAnalyzer,
  ws11LandingPageAnalyzer,
  ws12ConversionTrackingAnalyzer,
  ws13SearchTermsAnalyzer,
  ws14PerformanceTrendsAnalyzer,
];

function computeGrade(pct: number): string {
  if (pct >= 90) return 'A';
  if (pct >= 75) return 'B';
  if (pct >= 60) return 'C';
  if (pct >= 45) return 'D';
  return 'F';
}

export const auditRunnerService = {
  async runAudit(auditId: string): Promise<void> {
    const audit = await queryOne<Audit>(
      'SELECT * FROM audits WHERE id = $1',
      [auditId],
    );
    if (!audit) throw new Error(`Audit ${auditId} not found`);

    // Mark as parsing
    await query(
      `UPDATE audits SET status = 'parsing', started_at = NOW(), updated_at = NOW() WHERE id = $1`,
      [auditId],
    );

    let files;
    try {
      files = await fileParserService.parseAll(auditId);
    } catch (err) {
      await query(
        `UPDATE audits SET status = 'failed', error_message = $1, updated_at = NOW() WHERE id = $2`,
        [(err as Error).message, auditId],
      );
      return;
    }

    // Warn about missing optional files that affect specific workstreams
    const uploadedKeys = new Set(Object.keys(files));
    const OPTIONAL_FILE_WARNINGS: Array<{ key: string; affects: string }> = [
      { key: 'change_history',    affects: 'ws04, ws11 (bid strategy history, landing page changes)' },
      { key: 'adGroups',          affects: 'ws03, ws05 (structure, audience)' },
      { key: 'extensions',        affects: 'ws09 (ad extensions)' },
      { key: 'audienceSegments',  affects: 'ws05 (audience strategy)' },
      { key: 'conversionActions', affects: 'ws12 (conversion tracking)' },
    ];
    for (const { key, affects } of OPTIONAL_FILE_WARNINGS) {
      if (!uploadedKeys.has(key)) {
        console.warn(`[audit-runner] WARNING: ${key} not uploaded — ${affects} will have limited data`);
      }
    }

    // Mark as running
    await query(
      `UPDATE audits SET status = 'running', updated_at = NOW() WHERE id = $1`,
      [auditId],
    );

    const results: AnalyzerResult[] = [];

    for (let wsIndex = 0; wsIndex < ANALYZERS.length; wsIndex++) {
      const analyzer = ANALYZERS[wsIndex];
      const ctx = { audit, files, workstreamNumber: wsIndex + 1 };
      // Seed pending row
      await query(
        `INSERT INTO workstream_results (audit_id, workstream_id, workstream_name, status)
         VALUES ($1, $2, $3, 'running')
         ON CONFLICT (audit_id, workstream_id) DO UPDATE SET status = 'running'`,
        [auditId, analyzer.workstreamId, analyzer.workstreamName],
      );

      const startMs = Date.now();
      try {
        const result = await analyzer.analyze(ctx);
        results.push(result);

        if (result.skipped) {
          await query(
            `UPDATE workstream_results
             SET status = 'skipped', skipped_reason = $1, completed_at = NOW()
             WHERE audit_id = $2 AND workstream_id = $3`,
            [result.skippedReason, auditId, result.workstreamId],
          );
        } else {
          await query(
            `UPDATE workstream_results
             SET status = 'completed',
                 score = $1, severity = $2, summary = $3,
                 findings = $4, recommendations = $5, metrics = $6,
                 tokens_used = $7, duration_ms = $8, completed_at = NOW()
             WHERE audit_id = $9 AND workstream_id = $10`,
            [
              result.score,
              result.severity,
              result.summary,
              JSON.stringify(result.findings),
              JSON.stringify(result.recommendations),
              JSON.stringify(result.metrics),
              result.tokensUsed ?? null,
              result.durationMs,
              auditId,
              result.workstreamId,
            ],
          );
        }
      } catch (err) {
        const durationMs = Date.now() - startMs;
        await query(
          `UPDATE workstream_results
           SET status = 'failed', skipped_reason = $1, duration_ms = $2, completed_at = NOW()
           WHERE audit_id = $3 AND workstream_id = $4`,
          [(err as Error).message, durationMs, auditId, analyzer.workstreamId],
        );
        results.push({
          workstreamId: analyzer.workstreamId,
          workstreamName: analyzer.workstreamName,
          skipped: true,
          skippedReason: (err as Error).message,
        });
      }
    }

    // Build scorecard
    const completedResults = results.filter((r) => !r.skipped) as import('../types/analyzer.types').AnalyzerOutput[];
    const scoreSum = completedResults.reduce((sum, r) => sum + r.score, 0);
    // overall_score = average per workstream (0–5 range), not the raw sum
    const totalScore = completedResults.length > 0
      ? Math.round((scoreSum / completedResults.length) * 10) / 10
      : 0;
    const maxScore = 5;
    const scorePercentage = (totalScore / 5) * 100;
    const grade = computeGrade(scorePercentage);

    const topIssues = completedResults
      .filter((r) => r.severity === 'critical' || r.severity === 'review')
      .sort((a, b) => a.score - b.score)
      .slice(0, 5)
      .map((r) => ({
        workstreamId: r.workstreamId,
        workstreamName: r.workstreamName,
        score: r.score,
        severity: r.severity,
        title: r.findings[0]?.title ?? r.summary?.slice(0, 80) ?? '',
      }));

    await query(
      `INSERT INTO scorecards (audit_id, total_score, max_score, score_percentage, grade, top_issues)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (audit_id) DO UPDATE
         SET total_score = $2, max_score = $3, score_percentage = $4, grade = $5, top_issues = $6, updated_at = NOW()`,
      [auditId, totalScore, maxScore, scorePercentage, grade, JSON.stringify(topIssues)],
    );

    await query(
      `UPDATE audits SET status = 'completed', completed_at = NOW(), updated_at = NOW() WHERE id = $1`,
      [auditId],
    );

    // Individual score breakdown
    const scoreBreakdown = results
      .map((r) => r.skipped ? `${r.workstreamId}=skip` : `${r.workstreamId}=${(r as import('../types/analyzer.types').AnalyzerOutput).score}`)
      .join(', ');
    console.log(`[audit-runner] Scores: ${scoreBreakdown}`);
    console.log(`[audit-runner] Audit ${auditId} completed — score: ${totalScore}/5 (${scorePercentage.toFixed(1)}%) ${grade}`);
  },
};
