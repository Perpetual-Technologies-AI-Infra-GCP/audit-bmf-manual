export type Platform = 'google_ads' | 'meta_ads' | 'tiktok_ads';

export interface AuditSummary {
  id: string;
  date: string;
  platform: Platform;
  clientName: string;
  industry: string;
  layer: 'Back' | 'Middle' | 'Front';
  score: number;
  maxScore: number;
  status: 'completed' | 'running' | 'pending';
}

export interface WorkstreamData {
  id: number;
  domain: string;
  criterion: string;
  score: number;
  maxScore: number;
  currentState: string;
  targetState: string;
  finding: string;
  findingDetail: string;
  evidence: string;
  recommendation: string;
}

export interface KPI {
  label: string;
  value: string;
  color?: 'destructive' | 'warning' | 'success' | 'default';
}

export const recentAudits: AuditSummary[] = [
  {
    id: 'audit-1',
    date: '15 Feb 2026',
    platform: 'google_ads',
    clientName: 'UTP - Universidad Tecnológica del Perú',
    industry: 'Educación superior',
    layer: 'Middle',
    score: 2.4,
    maxScore: 5.0,
    status: 'completed',
  },
  {
    id: 'audit-2',
    date: '12 Feb 2026',
    platform: 'meta_ads',
    clientName: 'Ripley Perú',
    industry: 'Retail',
    layer: 'Middle',
    score: 3.1,
    maxScore: 5.0,
    status: 'completed',
  },
  {
    id: 'audit-3',
    date: '10 Feb 2026',
    platform: 'google_ads',
    clientName: 'Interbank',
    industry: 'Fintech',
    layer: 'Middle',
    score: 2.8,
    maxScore: 5.0,
    status: 'completed',
  },
  {
    id: 'audit-4',
    date: '28 Ene 2026',
    platform: 'google_ads',
    clientName: 'UTP - Universidad Tecnológica del Perú',
    industry: 'Educación superior',
    layer: 'Middle',
    score: 2.1,
    maxScore: 5.0,
    status: 'completed',
  },
];

export const scorecardKPIs: KPI[] = [
  { label: 'Search Terms', value: '324,538' },
  { label: 'Términos únicos', value: '152,643' },
  { label: 'Keywords activas', value: '11,049' },
  { label: 'Inversión total', value: '$991,095' },
  { label: 'Conversiones', value: '48,089' },
  { label: 'CPL promedio', value: '$20.61' },
  { label: 'Términos canibalizados', value: '62,267', color: 'destructive' },
  { label: 'KWs en Broad Match', value: '87.9%', color: 'destructive' },
];

export const workstreams: WorkstreamData[] = [
  {
    id: 1,
    domain: 'Account Architecture',
    criterion: 'Diseño de cuentas',
    score: 2,
    maxScore: 5,
    currentState: 'Canibalización entre campañas — Brand, Carrera, Genérica y Competencia capturan los mismos términos sin exclusiones cruzadas',
    targetState: 'Arquitectura limpia con roles claros por tipo de intención y exclusiones entre tipos de campaña',
    finding: '1,659 pares de campañas con overlap de keywords',
    findingDetail: 'El análisis de solapamiento entre campañas revela que 1,659 pares de campañas comparten keywords activas, generando competencia interna y fragmentación del presupuesto. Las campañas de Brand capturan términos genéricos, mientras que campañas genéricas capturan términos de marca, diluyendo la efectividad de ambas estrategias.',
    evidence: '1,659 pares con overlap. 4 tipos de campaña sin exclusiones. 62,267 términos canibalizados.',
    recommendation: 'Implementar exclusiones cruzadas entre campañas por tipo de intención. Definir roles claros: Brand (solo marca), Carrera (programa específico), Genérica (intención amplia), Competencia (competidores).',
  },
  {
    id: 2,
    domain: 'Channel Roles',
    criterion: 'Rol por canal',
    score: 2,
    maxScore: 5,
    currentState: 'Search y PMAX persiguen el mismo objetivo sin diferenciación de rol en el funnel',
    targetState: 'Search=captura alta intención, PMAX=cobertura inteligente, DG=consideración',
    finding: 'Search y PMAX capturan los mismos términos generando canibalización cross-canal',
    findingDetail: 'No existe una estrategia clara de roles por canal. Search y Performance Max compiten por los mismos términos de búsqueda, mientras que Display/Discovery no tiene un rol definido de consideración. Esto genera canibalización cross-canal y desperdicio de presupuesto.',
    evidence: 'Overlap Search-PMAX: 45% de términos. Sin exclusiones cross-canal implementadas.',
    recommendation: 'Definir roles claros: Search para intención explícita, PMAX para cobertura incremental con exclusiones, DG para consideración.',
  },
  {
    id: 3,
    domain: 'Budget Distribution',
    criterion: 'Distribución de inversión',
    score: 3,
    maxScore: 5,
    currentState: 'Concentración en campañas genéricas sin diferenciación de ROI por canal',
    targetState: 'Budget allocation basado en intención y retorno por segmento',
    finding: '3 campañas concentran 60% del presupuesto',
    findingDetail: 'El 60% del presupuesto total está concentrado en solo 3 campañas genéricas que no diferencian por nivel de intención ni retorno esperado. Las campañas de marca y alta intención reciben una fracción del presupuesto a pesar de tener mejor performance histórica.',
    evidence: '3 campañas = 60% presupuesto. Campañas de marca = 8% del presupuesto. ROI marca 3x vs genérica.',
    recommendation: 'Redistribuir presupuesto: 30% marca (alto ROI), 40% carrera (intención media), 30% genérica (cobertura).',
  },
  {
    id: 4,
    domain: 'Bid Strategy',
    criterion: 'Estrategia de puja',
    score: 3,
    maxScore: 5,
    currentState: 'Max Conversions sin tCPA/tROAS diferenciado por tipo de campaña',
    targetState: 'tCPA alineado a CPL objetivo por segmento y tipo de intención',
    finding: 'CPL promedio $20.61, sin bidding diferenciado por valor de conversión',
    findingDetail: 'Las campañas utilizan Max Conversions como estrategia de bidding sin definir targets de CPA o ROAS. Esto significa que Google optimiza por volumen sin considerar el valor diferenciado de cada tipo de conversión. Un lead de marca tiene valor diferente a un lead genérico.',
    evidence: 'CPL promedio $20.61. 0 campañas con tCPA. 0 campañas con tROAS.',
    recommendation: 'Migrar a tCPA por tipo de campaña: marca $15, carrera $20, genérica $25. Evaluar tROAS para campañas de alto valor.',
  },
  {
    id: 5,
    domain: 'Keywords & Intent',
    criterion: 'Keywords e intención',
    score: 2,
    maxScore: 5,
    currentState: 'Cobertura sin clasificación por nivel de intención',
    targetState: 'Keywords clasificadas: marca, programa, genérica, competencia',
    finding: '22,590 keywords totales sin clasificación por intención',
    findingDetail: 'Las 22,590 keywords de la cuenta no tienen clasificación por nivel de intención (marca, programa específico, genérica, competencia). Sin esta clasificación, es imposible asignar presupuesto, bidding y mensajes diferenciados por el nivel de intención del usuario.',
    evidence: '22,590 keywords sin clasificar. 0 labels de intención. 0 reglas automáticas por intención.',
    recommendation: 'Clasificar keywords en 4 niveles de intención. Implementar labels automáticos. Asignar bidding y presupuesto por nivel.',
  },
  {
    id: 6,
    domain: 'Match Types',
    criterion: 'Tipos de concordancia',
    score: 2,
    maxScore: 5,
    currentState: '87.9% broad, 11.9% phrase, 0.2% exact',
    targetState: 'Distribución equilibrada con exact para marca y alta intención',
    finding: 'Solo 26 keywords en concordancia exacta de 11,049 activas',
    findingDetail: 'La distribución de match types está extremadamente desbalanceada hacia Broad Match. Solo 26 de 11,049 keywords activas usan concordancia exacta, lo que significa que la cuenta no tiene control preciso sobre los términos de marca ni de alta intención comercial.',
    evidence: '87.9% broad, 11.9% phrase, 0.2% exact. 26 exact de 11,049 totales.',
    recommendation: 'Migrar keywords de marca a exact match. Crear estructura phrase match para intención media. Mantener broad solo con Smart Bidding maduro.',
  },
  {
    id: 7,
    domain: 'Campaign Structure',
    criterion: 'Estructura campañas/AG',
    score: 2,
    maxScore: 5,
    currentState: 'Micro-estructuras con AGs de <10 keywords y sin URLs finales diferenciadas',
    targetState: 'Estructura IA-first consolidada: 10-20 KWs por AG, URLs específicas por intención',
    finding: '60% de AGs con menos de 10 keywords',
    findingDetail: 'El 60% de los Ad Groups tienen menos de 10 keywords, generando fragmentación excesiva que impide al algoritmo de Smart Bidding acumular suficiente data para optimizar. Además, la mayoría de AGs no tienen URLs finales diferenciadas, enviando todo el tráfico a la misma landing page.',
    evidence: '60% AGs < 10 KWs. URL única en 80% de AGs. Fragmentación en 166 ad groups.',
    recommendation: 'Consolidar AGs a 10-20 KWs temáticas. Asignar URLs específicas por intención y programa.',
  },
  {
    id: 8,
    domain: 'Search Terms',
    criterion: 'Gestión de términos',
    score: 2,
    maxScore: 5,
    currentState: '62,267 términos canibalizados. Sin negativas actualizadas en el período',
    targetState: 'Negativas por intención, exclusiones cruzadas por campaña',
    finding: '13.4% del gasto en términos capturados por múltiples campañas',
    findingDetail: 'El análisis de search terms revela que 62,267 términos son capturados por múltiples campañas simultáneamente, representando el 13.4% del gasto total. Las listas de negativas no se han actualizado en el período analizado, permitiendo que términos irrelevantes y canibalizados sigan consumiendo presupuesto.',
    evidence: '62,267 términos canibalizados. 13.4% del gasto afectado. 0 actualizaciones de negativas.',
    recommendation: 'Crear listas de negativas por intención. Implementar exclusiones cruzadas entre campañas. Automatizar revisión semanal de términos.',
  },
  {
    id: 9,
    domain: 'Message Alignment',
    criterion: 'Alineación mensaje',
    score: 2,
    maxScore: 5,
    currentState: 'Anuncios genéricos sin diferenciación por carrera ni nivel de intención del buscador',
    targetState: 'Mensajes calificadores específicos por programa e intención del usuario',
    finding: 'Assets idénticos entre campañas de carrera y campañas genéricas',
    findingDetail: 'Los anuncios activos no diferencian el mensaje según la intención del usuario. Una keyword de alta intención como "estudiar ingeniería sistemas" recibe el mismo anuncio genérico que una búsqueda amplia como "universidades Lima". Esto reduce el Quality Score y la tasa de conversión.',
    evidence: '0 anuncios con mensajes calificadores. Quality Score promedio: 5.2/10. CTR por debajo del benchmark de industria.',
    recommendation: 'Crear mensajes específicos por tipo de intención: marca, carrera, genérico. Incluir calificadores de conversión (admisión abierta, becas disponibles).',
  },
  {
    id: 10,
    domain: 'Smart Bidding',
    criterion: 'Estrategia de puja automática',
    score: 2,
    maxScore: 5,
    currentState: '87.9% de KWs activas en Concordancia Amplia sin señales de audiencia para guiar el algoritmo',
    targetState: 'Smart Bidding maduro con señales de audiencia calificadas y broad match controlado',
    finding: '$66,354 gastados en términos sin intención. 4,358 términos fuera de foco',
    findingDetail: 'La cuenta opera casi exclusivamente con Concordancia Amplia (87.9% de las keywords activas), sin las señales de audiencia necesarias para que el algoritmo de Google optimice correctamente. Esto resulta en captura masiva de términos irrelevantes que diluyen el presupuesto.',
    evidence: '87.9% broad match. $66,354 en términos irrelevantes. 4,358 términos sin intención.',
    recommendation: 'Reducir broad match al 50-60%. Agregar listas de audiencia como señal. Implementar negativas proactivas.',
  },
  {
    id: 11,
    domain: 'Learning Governance',
    criterion: 'Estabilidad de modelos',
    score: 2,
    maxScore: 5,
    currentState: '327 pausas + 174 cambios de presupuesto en el período — learning period reseteado constantemente',
    targetState: 'Protocolo de cambios: máx 20% variación, evitar pausas durante learning',
    finding: '148 pausas en un solo día. 345 cambios de presupuesto en un día al cierre',
    findingDetail: 'El historial de cambios muestra un patrón destructivo para el machine learning de Google Ads. Se registraron 148 pausas de campaña en un solo día y 345 cambios de presupuesto concentrados al cierre del mes, reseteando constantemente la fase de aprendizaje del Smart Bidding.',
    evidence: '327 pausas totales. 174 cambios de presupuesto. 148 pausas en un día. 345 cambios en un día.',
    recommendation: 'Implementar protocolo de cambios: máximo 20% de variación, espaciar cambios 72h, no pausar durante learning period.',
  },
  {
    id: 12,
    domain: 'Automation & Signals',
    criterion: 'Automatización',
    score: 2,
    maxScore: 5,
    currentState: 'PMax sin search themes ni exclusiones. Asset groups con calidad Promedio/Deficiente',
    targetState: 'PMAX gobernado: search themes, exclusiones, asset groups diferenciados por audiencia',
    finding: '166 asset groups sin diferenciación. Sin search themes configurados',
    findingDetail: 'Las campañas Performance Max tienen 166 asset groups sin diferenciación clara por audiencia o intención. Los scores de calidad de assets son mayoritariamente Promedio o Deficiente, y no se están utilizando search themes para guiar al algoritmo hacia los términos deseados.',
    evidence: '166 asset groups. Calidad promedio/deficiente. 0 search themes configurados.',
    recommendation: 'Reducir a 5-10 asset groups diferenciados. Agregar search themes. Mejorar calidad de assets a Excelente.',
  },
  {
    id: 13,
    domain: 'Assets & Creative',
    criterion: 'Assets y creativos',
    score: 3,
    maxScore: 5,
    currentState: 'Assets genéricos sin diferenciación por carrera ni nivel de intención del usuario',
    targetState: 'Assets segmentados por carrera y nivel de intención con todos los formatos completos',
    finding: 'Múltiples asset groups sin títulos largos ni imágenes verticales',
    findingDetail: 'Los assets creativos son genéricos y no se diferencian por programa académico ni nivel de intención del usuario. Faltan formatos clave como títulos largos (90 caracteres) e imágenes verticales (4:5) que Google requiere para maximizar la cobertura en todos los inventarios.',
    evidence: '0 títulos largos de 90 chars. 0 imágenes verticales 4:5. Assets idénticos entre programas.',
    recommendation: 'Crear assets específicos por programa. Completar todos los formatos requeridos. A/B test de mensajes por intención.',
  },
  {
    id: 14,
    domain: 'Readiness',
    criterion: 'Readiness para escalar',
    score: 2,
    maxScore: 5,
    currentState: 'Cuenta no lista para escalar — fragmentación excesiva y learning inestable',
    targetState: 'Estructura consolidada, learning estable (4-6 sem), bidding maduro con tCPA',
    finding: 'Solo 20% de ad sets con learning estable',
    findingDetail: 'La cuenta no está en condiciones de escalar inversión de manera eficiente. La fragmentación excesiva, la inestabilidad del learning period y la ausencia de bidding diferenciado significan que aumentar presupuesto solo amplificaría las ineficiencias actuales. Solo el 20% de los ad sets tienen learning estable.',
    evidence: '20% learning estable. 80% en learning limitado o inactivo. Score general 2.4/5.0.',
    recommendation: 'Antes de escalar: consolidar estructura, estabilizar learning (4-6 semanas), implementar tCPA, limpiar negativas.',
  },
];

export const criticalFindings = [
  {
    id: 1,
    severity: 'critical' as const,
    title: 'Canibalización masiva entre campañas',
    workstream: 'Account Architecture',
    impact: '13.4% del gasto perdido ($132,807)',
  },
  {
    id: 2,
    severity: 'critical' as const,
    title: '87.9% de keywords en Broad Match sin governance',
    workstream: 'Match Types',
    impact: '$66,354 en términos irrelevantes',
  },
  {
    id: 3,
    severity: 'critical' as const,
    title: '148 pausas de campaña en un solo día',
    workstream: 'Learning Governance',
    impact: 'Reset completo del learning period',
  },
  {
    id: 4,
    severity: 'critical' as const,
    title: '62,267 términos de búsqueda canibalizados',
    workstream: 'Search Terms',
    impact: '$132,807 en competencia interna',
  },
  {
    id: 5,
    severity: 'warning' as const,
    title: 'Smart Bidding sin targets de CPA diferenciados',
    workstream: 'Smart Bidding',
    impact: 'CPL no optimizado por tipo de conversión',
  },
];

export const progressSteps = [
  'Procesando Informe de rendimiento de campaña...',
  'Identificando estructura de campañas activas...',
  'Procesando Informe de palabras clave de búsqueda...',
  'Analizando distribución de match types...',
  'Procesando Informe de términos de búsqueda...',
  'Detectando canibalización entre campañas...',
  'Procesando historial de cambios...',
  'Evaluando estabilidad del learning period...',
  'Analizando assets y señales creativas...',
  'Calculando scores por workstream...',
  'Generando hallazgos y recomendaciones...',
  'Construyendo scorecard final...',
];

export const workstreamNames = workstreams.map((w) => w.domain);

export const platformLabels: Record<Platform, string> = {
  google_ads: 'Google Ads',
  meta_ads: 'Meta Ads',
  tiktok_ads: 'TikTok Ads',
};
