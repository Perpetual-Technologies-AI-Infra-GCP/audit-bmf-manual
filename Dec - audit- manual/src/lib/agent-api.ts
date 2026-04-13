const API_BASE = import.meta.env.VITE_API_URL ?? '';

async function req<T = unknown>(path: string, options: RequestInit = {}): Promise<T> {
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
    const err = await response.json().catch(() => ({ message: response.statusText }));
    throw new Error(err.error ?? err.message ?? `API Error: ${response.status}`);
  }
  return response.json() as Promise<T>;
}

// ─── Platform / Layer types ───────────────────────────────────────────────────

export type Layer = 'back' | 'middle' | 'front';
export type Platform = 'google_ads' | 'meta_ads' | 'tiktok_ads' | 'dv360' | 'ga4_gtm';

export const LAYER_LABELS: Record<Layer, string> = {
  back: 'Back',
  middle: 'Middle',
  front: 'Front',
};

export const PLATFORM_LABELS: Record<Platform, string> = {
  google_ads: 'Google Ads',
  meta_ads: 'Meta Ads',
  tiktok_ads: 'TikTok Ads',
  dv360: 'DV360',
  ga4_gtm: 'GA4 & GTM',
};

/** Platforms available per layer */
export function getPlatforms(layer: Layer): Platform[] {
  if (layer === 'back') return ['ga4_gtm'];
  return ['google_ads', 'meta_ads', 'tiktok_ads', 'dv360'];
}

/** Only middle + google_ads has the 14 workstreams configured */
export function isConfigured(layer: Layer, platform: Platform): boolean {
  return layer === 'middle' && platform === 'google_ads';
}

// ─── Workstream catalogue (used for placeholder slots) ───────────────────────

export const WORKSTREAMS = [
  { id: 'ws01', name: 'Channel Roles & Campaign Objetivos' },
  { id: 'ws02', name: 'Budget Distribution & Eficiencia' },
  { id: 'ws03', name: 'Estructura de Campañas & Ad Groups' },
  { id: 'ws04', name: 'Estrategia de Pujas & Smart Bidding' },
  { id: 'ws05', name: 'Audience Strategy & Segmentación' },
  { id: 'ws06', name: 'Match Types & Cobertura de Keywords' },
  { id: 'ws07', name: 'Negative Keywords & Filtrado' },
  { id: 'ws08', name: 'Quality Score & Relevancia' },
  { id: 'ws09', name: 'Ad Extensions & Assets' },
  { id: 'ws10', name: 'Ad Copy & Creative Quality' },
  { id: 'ws11', name: 'Landing Page Experience' },
  { id: 'ws12', name: 'Conversion Tracking & Attribution' },
  { id: 'ws13', name: 'Search Terms & Intent Coverage' },
  { id: 'ws14', name: 'Performance Trends & KPIs Globales' },
] as const;

// ─── Types ────────────────────────────────────────────────────────────────────

export interface AgentLogSummary {
  id: string;
  workstream_id: string;
  workstream_name: string;
  workstream_number: number | null;
  tokens_input: number | null;
  tokens_output: number | null;
  tokens_total: number | null;
  duration_ms: number | null;
  model: string | null;
  status: 'success' | 'error';
  error_message: string | null;
  created_at: string;
}

export interface AgentLogDetail extends AgentLogSummary {
  system_prompt_used: string;
  user_message: string;
  raw_response: string;
  parsed_response: Record<string, unknown> | null;
}

export interface PromptTemplate {
  workstreamId: string;
  workstreamName: string;
  systemPrompt: string;
  version: number;
  isCustom: boolean;
  updatedAt: string | null;
  source: 'db' | 'file' | 'default';
}

export interface PromptHistoryEntry {
  id: string;
  version: number;
  preview: string;
  change_notes: string | null;
  changed_at: string;
}

export interface AnalyzerConfig {
  workstreamId: string;
  workstreamName: string;
  config: Record<string, unknown>;
  isCustom: boolean;
  updatedAt: string | null;
}

export interface GlobalPrompt {
  platform: Platform;
  layer: Layer;
  systemPrompt: string;
  version: number;
  isCustom: boolean;
  updatedAt: string | null;
  source: 'db' | 'file' | 'empty';
}

// ─── Helper: build query string ───────────────────────────────────────────────

function qs(platform: Platform, layer: Layer) {
  return `?platform=${platform}&layer=${layer}`;
}

// ─── API ──────────────────────────────────────────────────────────────────────

export const agentApi = {
  getLogs(auditId: string) {
    return req<AgentLogSummary[]>(`/api/agent/logs/${auditId}`);
  },
  getLogDetail(auditId: string, workstreamId: string) {
    return req<AgentLogDetail>(`/api/agent/logs/${auditId}/${workstreamId}`);
  },

  // ─── Prompts ──────────────────────────────────────────────────────────────
  getPrompts(platform: Platform, layer: Layer) {
    return req<PromptTemplate[]>(`/api/agent/prompts${qs(platform, layer)}`);
  },
  getPrompt(workstreamId: string, platform: Platform, layer: Layer) {
    return req<PromptTemplate>(`/api/agent/prompts/${workstreamId}${qs(platform, layer)}`);
  },
  savePrompt(workstreamId: string, systemPrompt: string, changeNotes?: string, platform?: Platform, layer?: Layer) {
    const query = platform && layer ? qs(platform, layer) : '';
    return req<{ workstreamId: string; version: number; message: string }>(
      `/api/agent/prompts/${workstreamId}${query}`,
      { method: 'PUT', body: JSON.stringify({ systemPrompt, changeNotes }) },
    );
  },
  restorePrompt(workstreamId: string, platform?: Platform, layer?: Layer) {
    const query = platform && layer ? qs(platform, layer) : '';
    return req<{ workstreamId: string; message: string }>(
      `/api/agent/prompts/${workstreamId}/restore${query}`,
      { method: 'POST' },
    );
  },
  getPromptHistory(workstreamId: string, platform?: Platform, layer?: Layer) {
    const query = platform && layer ? qs(platform, layer) : '';
    return req<PromptHistoryEntry[]>(`/api/agent/prompts/${workstreamId}/history${query}`);
  },

  // ─── Global Prompt ────────────────────────────────────────────────────────
  getGlobalPrompt(platform: Platform, layer: Layer) {
    return req<GlobalPrompt>(`/api/agent/global-prompt${qs(platform, layer)}`);
  },
  saveGlobalPrompt(systemPrompt: string, platform: Platform, layer: Layer) {
    return req<{ platform: string; layer: string; version: number; message: string }>(
      `/api/agent/global-prompt${qs(platform, layer)}`,
      { method: 'PUT', body: JSON.stringify({ systemPrompt }) },
    );
  },
  restoreGlobalPrompt(platform: Platform, layer: Layer) {
    return req<{ platform: string; layer: string; message: string }>(
      `/api/agent/global-prompt/restore${qs(platform, layer)}`,
      { method: 'POST' },
    );
  },

  // ─── Configs ──────────────────────────────────────────────────────────────
  getConfigs(platform: Platform, layer: Layer) {
    return req<AnalyzerConfig[]>(`/api/agent/configs${qs(platform, layer)}`);
  },
  getConfig(workstreamId: string, platform: Platform, layer: Layer) {
    return req<AnalyzerConfig>(`/api/agent/configs/${workstreamId}${qs(platform, layer)}`);
  },
  saveConfig(workstreamId: string, config: Record<string, unknown>, platform?: Platform, layer?: Layer) {
    const query = platform && layer ? qs(platform, layer) : '';
    return req<{ workstreamId: string; message: string }>(
      `/api/agent/configs/${workstreamId}${query}`,
      { method: 'PUT', body: JSON.stringify({ config }) },
    );
  },
  restoreConfig(workstreamId: string, platform?: Platform, layer?: Layer) {
    const query = platform && layer ? qs(platform, layer) : '';
    return req<{ workstreamId: string; message: string }>(
      `/api/agent/configs/${workstreamId}/restore${query}`,
      { method: 'POST' },
    );
  },
};
