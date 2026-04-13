export type GoogleAdsMiddleFileKey =
  | 'campaign_performance'
  | 'keywords'
  | 'search_terms'
  | 'negative_keywords'
  | 'change_history'
  | 'asset_groups_search'
  | 'asset_groups_pmax'
  | 'asset_groups_demand_gen';

export interface FileRequirement {
  key: GoogleAdsMiddleFileKey;
  label: string;
  description: string;
  required: boolean;
  feedsWorkstreams: string[];
  exportInstructions: string;
  acceptedFormats: string[];
}

export const googleAdsMiddleFiles: FileRequirement[] = [
  {
    key: 'campaign_performance',
    label: 'Informe de rendimiento de campaña',
    description: 'Incluye columnas: objetivo de conversión, estrategia de oferta, impresiones, clics, conversiones, costo',
    required: true,
    feedsWorkstreams: ['Account Architecture', 'Channel Roles', 'Budget Distribution', 'Bid Strategy', 'Smart Bidding', 'Readiness'],
    exportInstructions: 'Google Ads → Campañas → Columnas → Agregar: Objetivo de conversión, Estrategia de oferta → Descargar',
    acceptedFormats: ['.csv', '.xlsx', '.xls'],
  },
  {
    key: 'keywords',
    label: 'Informe de palabras clave de búsqueda',
    description: 'Palabras clave activas con match type, estado, métricas de rendimiento',
    required: true,
    feedsWorkstreams: ['Keywords & Intent', 'Match Types', 'Campaign Structure'],
    exportInstructions: 'Google Ads → Palabras clave → Descargar tabla',
    acceptedFormats: ['.csv', '.xlsx', '.xls'],
  },
  {
    key: 'search_terms',
    label: 'Informe de términos de búsqueda',
    description: 'Términos reales capturados por las campañas de búsqueda',
    required: true,
    feedsWorkstreams: ['Search Terms'],
    exportInstructions: 'Google Ads → Palabras clave → Términos de búsqueda → Descargar',
    acceptedFormats: ['.csv', '.xlsx', '.xls'],
  },
  {
    key: 'negative_keywords',
    label: 'Informe de palabras clave negativas',
    description: 'Lista de negativas a nivel de campaña y grupo de anuncios',
    required: true,
    feedsWorkstreams: ['Search Terms'],
    exportInstructions: 'Google Ads → Palabras clave → Palabras clave negativas → Descargar',
    acceptedFormats: ['.csv', '.xlsx', '.xls'],
  },
  {
    key: 'change_history',
    label: 'Informe de historial de cambios',
    description: 'Registro de cambios realizados en la cuenta (presupuesto, puja, pausas)',
    required: true,
    feedsWorkstreams: ['Bid Strategy', 'Learning Governance'],
    exportInstructions: 'Google Ads → Herramientas → Historial de cambios → Descargar',
    acceptedFormats: ['.csv', '.xlsx', '.xls'],
  },
  {
    key: 'asset_groups_search',
    label: 'Informe de grupos de recursos — Search',
    description: 'Assets de anuncios responsivos de búsqueda (RSA): titulares, descripciones',
    required: false,
    feedsWorkstreams: ['Campaign Structure', 'Message Alignment', 'Assets & Creative'],
    exportInstructions: 'Google Ads → Anuncios → Filtrar por tipo RSA → Descargar',
    acceptedFormats: ['.csv', '.xlsx', '.xls'],
  },
  {
    key: 'asset_groups_pmax',
    label: 'Informe de grupos de recursos — PMax',
    description: 'Assets de campañas Performance Max: imágenes, videos, textos',
    required: false,
    feedsWorkstreams: ['Assets & Creative'],
    exportInstructions: 'Google Ads → Campañas PMax → Grupos de recursos → Descargar',
    acceptedFormats: ['.csv', '.xlsx', '.xls'],
  },
  {
    key: 'asset_groups_demand_gen',
    label: 'Informe de grupos de recursos — Demand Gen',
    description: 'Assets de campañas Demand Gen: imágenes, videos, carruseles',
    required: false,
    feedsWorkstreams: ['Assets & Creative'],
    exportInstructions: 'Google Ads → Campañas Demand Gen → Grupos de recursos → Descargar',
    acceptedFormats: ['.csv', '.xlsx', '.xls'],
  },
];
