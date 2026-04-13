export type AnalysisType = 'complete' | 'focused';
export type Layer = 'back' | 'middle' | 'front';
export type AuditPlatform = 'google_ads' | 'meta_ads' | 'tiktok_ads' | 'dv360';

export type ConversionObjective =
  | 'lead_form'
  | 'purchase'
  | 'registration'
  | 'app_download'
  | 'call'
  | 'other';

export const industryOptions = [
  'Educación superior',
  'E-commerce',
  'Fintech',
  'SaaS',
  'Retail',
  'Salud',
  'Inmobiliaria',
  'Turismo',
  'Otro',
] as const;

export const conversionObjectiveLabels: Record<ConversionObjective, string> = {
  lead_form: 'Lead (formulario)',
  purchase: 'Compra',
  registration: 'Registro',
  app_download: 'Descarga de app',
  call: 'Llamada',
  other: 'Otro (especificar)',
};

export const platformLabels: Record<AuditPlatform, string> = {
  google_ads: 'Google Ads',
  meta_ads: 'Meta Ads',
  tiktok_ads: 'TikTok Ads',
  dv360: 'DV360',
};

export const layerLabels: Record<Layer, string> = {
  back: 'Back',
  middle: 'Middle',
  front: 'Front',
};

export interface UploadedFile {
  id: string;
  fileKey: string;
  fileName: string;
  fileSize: number;
  file: File | null;
  status: 'pending' | 'uploading' | 'uploaded' | 'error';
  backendFileId?: string;
  parsedRows?: number | null;
  errorMessage?: string;
}

export interface AuditConfig {
  clientName: string;
  industry: string;
  businessObjective: string;
  conversionObjective: ConversionObjective | '';
  conversionObjectiveOther: string;
  analysisType: AnalysisType;
  selectedWorkstreams: number[];
  layer: Layer;
  platform: AuditPlatform;
  files: UploadedFile[];
}

export const defaultAuditConfig: AuditConfig = {
  clientName: '',
  industry: '',
  businessObjective: '',
  conversionObjective: '',
  conversionObjectiveOther: '',
  analysisType: 'complete',
  selectedWorkstreams: [],
  layer: 'middle',
  platform: 'google_ads',
  files: [],
};
