export interface WorkstreamDefinition {
  id: number;
  name: string;
  shortName: string;
  criterion: string;
  objective: string;
  requiredFiles: string[];
}

export const workstreamDefinitions: WorkstreamDefinition[] = [
  {
    id: 1,
    name: 'Arquitectura general de Google Ads',
    shortName: 'Account Architecture',
    criterion: 'Diseño de cuentas',
    objective: 'Validar si la estructura actual es lógica, escalable y alineada a los objetivos de negocio',
    requiredFiles: ['campaign_performance'],
  },
  {
    id: 2,
    name: 'Definición de rol por canal',
    shortName: 'Channel Roles',
    criterion: 'Rol por canal',
    objective: 'Evaluar si cada solución Google tiene un rol claro dentro del funnel',
    requiredFiles: ['campaign_performance'],
  },
  {
    id: 3,
    name: 'Distribución estratégica de inversión',
    shortName: 'Budget Distribution',
    criterion: 'Distribución de inversión',
    objective: 'Validar si el budget allocation responde a intención y rol, no a inercia histórica',
    requiredFiles: ['campaign_performance'],
  },
  {
    id: 4,
    name: 'Estrategia de puja a nivel estructural',
    shortName: 'Bid Strategy',
    criterion: 'Estrategia de puja',
    objective: 'Evaluar si la lógica de puja acompaña el objetivo del negocio',
    requiredFiles: ['campaign_performance', 'change_history'],
  },
  {
    id: 5,
    name: 'Estrategia de keywords e intención',
    shortName: 'Keywords & Intent',
    criterion: 'Keywords e intención',
    objective: 'Evaluar si la cobertura de keywords responde a intención real y a objetivos de negocio',
    requiredFiles: ['keywords'],
  },
  {
    id: 6,
    name: 'Uso de match types y control de expansión',
    shortName: 'Match Types',
    criterion: 'Tipos de concordancia',
    objective: 'Validar si el uso de match types permite capturar intención sin perder control',
    requiredFiles: ['keywords'],
  },
  {
    id: 7,
    name: 'Estructura de campañas y ad groups (Search)',
    shortName: 'Campaign Structure',
    criterion: 'Estructura campañas/AG',
    objective: 'Evaluar si la estructura facilita relevancia, lectura y optimización por intención',
    requiredFiles: ['keywords', 'asset_groups_search'],
  },
  {
    id: 8,
    name: 'Gestión de términos de búsqueda',
    shortName: 'Search Terms',
    criterion: 'Gestión de términos',
    objective: 'Evaluar si existe control real de la demanda capturada',
    requiredFiles: ['search_terms', 'negative_keywords'],
  },
  {
    id: 9,
    name: 'Alineación mensaje — intención — negocio',
    shortName: 'Message Alignment',
    criterion: 'Alineación mensaje',
    objective: 'Validar que el mensaje publicitario acompañe la intención capturada',
    requiredFiles: ['asset_groups_search'],
  },
  {
    id: 10,
    name: 'Uso estratégico de Smart Bidding',
    shortName: 'Smart Bidding',
    criterion: 'Estrategia de puja automática',
    objective: 'Evaluar madurez en el uso de pujas automáticas',
    requiredFiles: ['campaign_performance'],
  },
  {
    id: 11,
    name: 'Gestión del learning y estabilidad operativa',
    shortName: 'Learning Governance',
    criterion: 'Estabilidad de modelos',
    objective: 'Validar si la operación diaria respeta los ciclos de aprendizaje de la IA',
    requiredFiles: ['change_history'],
  },
  {
    id: 12,
    name: 'Uso de automatización y señales',
    shortName: 'Automation & Signals',
    criterion: 'Automatización',
    objective: 'Evaluar si la automatización se usa de forma estratégica',
    requiredFiles: ['campaign_performance', 'asset_groups_pmax'],
  },
  {
    id: 13,
    name: 'Optimización de assets y señales creativas',
    shortName: 'Assets & Creative',
    criterion: 'Assets y creativos',
    objective: 'Validar si los assets permiten diferenciar intención y calidad',
    requiredFiles: ['asset_groups_search', 'asset_groups_pmax', 'asset_groups_demand_gen'],
  },
  {
    id: 14,
    name: 'Readiness para escalar inversión',
    shortName: 'Readiness',
    criterion: 'Readiness para escalar',
    objective: 'Determinar capacidad incremental de inversión sin perder control',
    requiredFiles: ['campaign_performance'],
  },
];
