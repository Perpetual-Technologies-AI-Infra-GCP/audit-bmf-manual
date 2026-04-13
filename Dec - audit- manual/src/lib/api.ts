const API_BASE = import.meta.env.VITE_API_URL ?? '';

async function apiRequest<T = unknown>(path: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem('auth_token');

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers as Record<string, string> | undefined),
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: response.statusText }));
    throw new Error(error.error ?? error.message ?? `API Error: ${response.status}`);
  }

  return response.json() as Promise<T>;
}

async function apiUpload<T = unknown>(path: string, formData: FormData): Promise<T> {
  const token = localStorage.getItem('auth_token');

  const response = await fetch(`${API_BASE}${path}`, {
    method: 'POST',
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: formData,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: response.statusText }));
    throw new Error(error.error ?? error.message ?? `Upload Error: ${response.status}`);
  }

  return response.json() as Promise<T>;
}

// ── Types ─────────────────────────────────────────────────────────────────────

export interface AuthUser {
  id: string;
  email: string;
  fullName: string | null;
  role: string;
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
}

export interface AuditRow {
  id: string;
  user_id: string;
  client_name: string;
  industry: string;
  business_objective: string | null;
  conversion_objective: string | null;
  analysis_type: string;
  platform: string;
  layer: string;
  status: 'pending' | 'parsing' | 'running' | 'completed' | 'failed';
  error_message: string | null;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
  total_score?: number | null;
  score_percentage?: number | null;
  grade?: string | null;
  files_count?: string;
}

export interface AuditStatus {
  id: string;
  status: AuditRow['status'];
  error_message: string | null;
  started_at: string | null;
  completed_at: string | null;
  total_score?: number | null;
  score_percentage?: number | null;
  grade?: string | null;
  workstreams?: Array<{
    workstreamId: string;
    workstreamName: string;
    status: string;
    score: number | null;
    severity: string | null;
  }> | null;
}

export interface FileRow {
  id: string;
  audit_id: string;
  file_key: string;
  file_name: string;
  file_size: number;
  mime_type: string | null;
  stored_path: string;
  parsed_rows: number | null;
  parsed_at: string | null;
  created_at: string;
}

export interface WorkstreamResult {
  workstream_id: string;
  workstream_name: string;
  score: number | null;
  max_score: number;
  severity: 'critical' | 'review' | 'good' | 'excellent' | null;
  summary: string | null;
  findings: unknown[];
  recommendations: unknown[];
  metrics: Record<string, unknown>;
  status: string;
  skipped_reason: string | null;
  tokens_used: number | null;
  duration_ms: number | null;
  completed_at: string | null;
}

export interface ScorecardResponse {
  audit: AuditRow;
  workstreams: WorkstreamResult[];
}

// ── API client ────────────────────────────────────────────────────────────────

export const api = {
  // Auth
  login: (email: string, password: string) =>
    apiRequest<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  register: (data: { email: string; password: string; fullName: string }) =>
    apiRequest<AuthResponse>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getMe: () => apiRequest<AuthUser>('/api/auth/me'),

  // Audits
  createAudit: (data: {
    clientName: string;
    industry: string;
    businessObjective?: string;
    conversionObjective?: string;
    analysisType?: string;
    platform?: string;
    layer?: string;
  }) =>
    apiRequest<AuditRow>('/api/audits', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  listAudits: () => apiRequest<AuditRow[]>('/api/audits'),

  getAudit: (id: string) => apiRequest<AuditRow>(`/api/audits/${id}`),

  getAuditStatus: (id: string) => apiRequest<AuditStatus>(`/api/audits/${id}/status`),

  executeAudit: (id: string) =>
    apiRequest<{ message: string; auditId: string }>(`/api/audits/${id}/run`, {
      method: 'POST',
    }),

  // Files
  uploadFile: (auditId: string, fileKey: string, file: File) => {
    const formData = new FormData();
    formData.append('fileKey', fileKey);
    formData.append('file', file);
    return apiUpload<FileRow>(`/api/files/${auditId}/upload`, formData);
  },

  listFiles: (auditId: string) => apiRequest<FileRow[]>(`/api/files/${auditId}`),

  deleteFile: (auditId: string, fileKey: string) =>
    apiRequest<{ message: string }>(`/api/files/${auditId}/${fileKey}`, {
      method: 'DELETE',
    }),

  // Scorecard
  getScorecard: (auditId: string) =>
    apiRequest<ScorecardResponse>(`/api/scorecard/${auditId}`),
};
