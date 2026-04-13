export interface ParsedFileData {
  fileKey: string;
  rows: Record<string, unknown>[];
  headers: string[];
  rowCount: number;
  normalizedHeaders: Record<string, string>; // original → normalized
}

export interface ParsedAuditFiles {
  campaigns?: ParsedFileData;
  adGroups?: ParsedFileData;
  keywords?: ParsedFileData;
  searchTerms?: ParsedFileData;
  ads?: ParsedFileData;
  extensions?: ParsedFileData;
  conversionActions?: ParsedFileData;
  audienceSegments?: ParsedFileData;
}

// Column aliases — Spanish UI labels and English API export headers both normalize to canonical keys
export const COLUMN_ALIASES: Record<string, string[]> = {
  // Campaigns
  campaign_name:       ['Campaña', 'Campaign', 'campaign', 'nombre_campaña'],
  campaign_status:     ['Estado campaña', 'Campaign status', 'estado'],
  campaign_type:       ['Tipo de campaña', 'Campaign type', 'tipo'],
  budget:              ['Presupuesto', 'Budget', 'budget_amount'],
  impressions:         ['Impresiones', 'Impressions', 'impr.'],
  clicks:              ['Clics', 'Clicks', 'clics'],
  cost:                ['Costo', 'Cost', 'coste', 'spend', 'cost_micros'],
  ctr:                 ['CTR', 'ctr'],
  avg_cpc:             ['CPC promedio', 'Avg. CPC', 'cpc'],
  conversions:         ['Conversiones', 'Conversions', 'conv.'],
  conversion_rate:     ['Tasa de conv.', 'Conv. rate', 'conv_rate'],
  cost_per_conversion: ['Costo/conv.', 'Cost/conv.', 'cpa'],
  roas:                ['ROAS', 'roas', 'Conv. value/cost'],
  search_impr_share:   ['Impr. cuota búsq.', 'Search Impr. share', 'search_impression_share'],
  lost_is_budget:      ['Impr. perd. presup.', 'Lost IS (budget)', 'search_lost_is_budget'],
  lost_is_rank:        ['Impr. perd. ranking', 'Lost IS (rank)', 'search_lost_is_rank'],

  // Ad Groups
  ad_group_name:       ['Grupo de anuncios', 'Ad group', 'ad_group'],
  bid_strategy:        ['Estrategia de puja', 'Bid strategy', 'bidding_strategy'],
  target_cpa:          ['CPA objetivo', 'Target CPA', 'target_cpa_micros'],
  target_roas:         ['ROAS objetivo', 'Target ROAS', 'target_roas'],

  // Keywords
  keyword:             ['Palabra clave', 'Keyword', 'keyword_text'],
  match_type:          ['Tipo de concordancia', 'Match type', 'keyword_match_type'],
  quality_score:       ['Nivel de calidad', 'Quality Score', 'quality_score'],
  expected_ctr:        ['CTR esperado', 'Exp. CTR', 'expected_clickthrough_rate'],
  ad_relevance:        ['Relevancia del anuncio', 'Ad relevance', 'creative_quality_score'],
  landing_page_exp:    ['Exp. página destino', 'Landing page exp.', 'post_click_quality_score'],
  max_cpc:             ['CPC máx.', 'Max CPC', 'cpc_bid_micros'],

  // Search Terms
  search_term:         ['Término de búsqueda', 'Search term', 'search_query'],

  // Ads
  headline_1:          ['Título 1', 'Headline 1', 'headline1'],
  headline_2:          ['Título 2', 'Headline 2', 'headline2'],
  description_1:       ['Descripción 1', 'Description 1', 'description1'],
  final_url:           ['URL final', 'Final URL', 'final_urls'],
  ad_type:             ['Tipo de anuncio', 'Ad type'],
  ad_status:           ['Estado del anuncio', 'Ad status'],
  ad_strength:         ['Nivel de anuncio', 'Ad strength'],

  // Extensions
  extension_type:      ['Tipo de extensión', 'Asset type', 'extension_type'],
  extension_text:      ['Texto', 'Text', 'asset_text'],
  approval_status:     ['Estado de aprobación', 'Approval status'],

  // Conversions
  conversion_name:     ['Nombre de conversión', 'Conversion action', 'conversion_action_name'],
  category:            ['Categoría', 'Category', 'conversion_category'],
  counting:            ['Conteo', 'Counting', 'counting_type'],
  attribution_model:   ['Modelo de atribución', 'Attribution model'],
  lookback_window:     ['Ventana de conversión', 'Click-through conversion window'],
  value:               ['Valor', 'Value', 'default_value'],
};
