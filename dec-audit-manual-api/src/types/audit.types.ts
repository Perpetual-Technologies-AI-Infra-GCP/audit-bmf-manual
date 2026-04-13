export type AuditStatus = 'pending' | 'parsing' | 'running' | 'completed' | 'failed';
export type WorkstreamStatus = 'pending' | 'skipped' | 'running' | 'completed' | 'failed';
export type Severity = 'critical' | 'review' | 'good' | 'excellent';
export type Layer = 'back' | 'middle' | 'front';
export type Platform = 'google_ads' | 'meta' | 'tiktok' | 'dv360';

export interface Audit {
  id: string;
  userId: string;
  clientName: string;
  industry: string;
  businessObjective?: string;
  conversionObjective?: string;
  analysisType: 'complete' | 'focused';
  platform: Platform;
  layer: Layer;
  status: AuditStatus;
  errorMessage?: string;
  startedAt?: string;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuditFile {
  id: string;
  auditId: string;
  fileKey: string;
  fileName: string;
  fileSize: number;
  mimeType?: string;
  storedPath: string;
  parsedRows?: number;
  parsedAt?: string;
  createdAt: string;
}

export interface WorkstreamResult {
  id: string;
  auditId: string;
  workstreamId: string;
  workstreamName: string;
  score?: number;
  maxScore: number;
  severity?: Severity;
  summary?: string;
  findings: Finding[];
  recommendations: Recommendation[];
  metrics: Record<string, unknown>;
  status: WorkstreamStatus;
  skippedReason?: string;
  tokensUsed?: number;
  durationMs?: number;
  completedAt?: string;
  createdAt: string;
}

export interface Finding {
  title: string;
  description?: string;        // legacy
  finding_detail?: string;     // "• [dato cuantificable]: [impacto]" bullets (new format)
  evidence?: string;           // "• [métrica]: [valor]" bullets (new format)
  severity: Severity;
  affectedItems?: string[];    // legacy
  data?: Record<string, unknown>;
}

export interface Recommendation {
  title: string;
  description?: string;        // legacy
  recommendation?: string;     // "• [Verbo]: [acción] → [resultado]" bullets (new format)
  priority: 'high' | 'medium' | 'low';
  effort: 'low' | 'medium' | 'high';
}

export interface Scorecard {
  id: string;
  auditId: string;
  totalScore: number;
  maxScore: number;
  scorePercentage: number;
  grade: string;
  executiveSummary?: string;
  topIssues: TopIssue[];
  createdAt: string;
  updatedAt: string;
}

export interface TopIssue {
  workstreamId: string;
  workstreamName: string;
  score: number;
  severity: Severity;
  title: string;
}

export interface CreateAuditDto {
  clientName: string;
  industry: string;
  businessObjective?: string;
  conversionObjective?: string;
  analysisType?: 'complete' | 'focused';
  platform?: Platform;
  layer?: Layer;
}
