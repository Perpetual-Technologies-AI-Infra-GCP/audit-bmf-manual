import { ParsedAuditFiles } from './parser.types';
import { Audit } from './audit.types';
import { Finding, Recommendation, Severity } from './audit.types';

export interface AnalyzerContext {
  audit: Audit;
  files: ParsedAuditFiles;
  workstreamNumber?: number;
}

export type AnalyzerMetrics = Record<string, unknown>;

export interface AnalyzerOutput {
  workstreamId: string;
  workstreamName: string;
  score: number;          // 0–5
  maxScore: number;       // always 5
  severity: Severity;
  summary: string;
  findings: Finding[];
  recommendations: Recommendation[];
  metrics: AnalyzerMetrics;
  tokensUsed?: number;
  durationMs: number;
  skipped: false;
}

export interface AnalyzerSkipped {
  workstreamId: string;
  workstreamName: string;
  skipped: true;
  skippedReason: string;
}

export type AnalyzerResult = AnalyzerOutput | AnalyzerSkipped;

export interface WorkstreamAnalyzer {
  workstreamId: string;
  workstreamName: string;
  requiredFiles: string[];
  analyze(ctx: AnalyzerContext): Promise<AnalyzerResult>;
}

export interface ClaudeWorkstreamInput {
  workstreamId: string;
  workstreamName: string;
  criterion: string;
  objective: string;
  clientContext: {
    clientName: string;
    industry: string;
    businessObjective?: string;
    conversionObjective?: string;
  };
  metrics: AnalyzerMetrics;
  sampleData?: Record<string, unknown>[];
}

export interface ClaudeWorkstreamOutput {
  score: number;
  severity: Severity;
  summary: string;
  current_state?: string;   // new snake_case format
  target_state?: string;    // new snake_case format
  currentState?: string;    // legacy (kept for backward compat)
  targetState?: string;     // legacy (kept for backward compat)
  findings: Finding[];
  recommendations: Recommendation[];
}
