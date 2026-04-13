# DEC Manual Audit Platform — CLAUDE.md

## Contexto del proyecto

Plataforma web donde un consultor sube archivos exportados manualmente desde Google Ads (y próximamente Meta Ads, TikTok Ads, DV360, GA4, GTM) y un agente LLM los analiza para generar un scorecard de auditoría usando el framework DEC (Digital Experience Consulting) de Perpetual Technologies.

**Este MVP se enfoca exclusivamente en: Auditoría Middle Layer — Google Ads.**
Las demás combinaciones (Back/GA4+GTM, Middle/Meta, Middle/TikTok, Front/*) deben aparecer como "Próximamente".

---

## Stack técnico actual

- **Framework:** React 18 + TypeScript + Vite
- **Styling:** Tailwind CSS 3 + shadcn/ui components
- **Routing:** react-router-dom v6
- **State:** React Query (@tanstack/react-query) + useState local
- **UI Components:** Radix UI primitives via shadcn/ui
- **Icons:** lucide-react
- **Charts:** recharts (disponible pero no usado aún)
- **Package manager:** npm (package-lock.json presente)

---

## Estructura de archivos actual

```
src/
├── App.tsx                     # Router principal
├── main.tsx                    # Entry point
├── index.css                   # Estilos globales + Tailwind
├── pages/
│   ├── Login.tsx               # Pantalla de login (Google + email)
│   ├── Dashboard.tsx           # Dashboard con cuentas y auditorías
│   ├── NewAudit.tsx            # Wizard de 3 pasos (actual, hay que rediseñar)
│   ├── AuditRunning.tsx        # Progreso de auditoría
│   ├── AuditScorecard.tsx      # Scorecard con resultados
│   ├── Index.tsx               # Placeholder (no usado)
│   └── NotFound.tsx            # 404
├── components/
│   ├── DashboardLayout.tsx     # Layout con sidebar
│   ├── AppSidebar.tsx          # Sidebar navigation
│   ├── ScoreIndicator.tsx      # Círculo con score (ej: 2.4/5)
│   ├── KPICard.tsx             # Card de KPI
│   ├── WorkstreamRow.tsx       # Fila de workstream en scorecard
│   ├── SeverityBadge.tsx       # Badge CRÍTICO / REVISAR
│   ├── StatusBadge.tsx         # Badge de estado
│   ├── PlatformIcon.tsx        # Iconos de plataforma
│   ├── ProgressStep.tsx        # Step en progreso de auditoría
│   ├── NavLink.tsx             # Link de navegación
│   └── ui/                    # shadcn/ui components (no tocar)
├── lib/
│   ├── utils.ts               # cn() helper
│   └── mock-data.ts           # Datos mock actuales
└── hooks/
    ├── use-mobile.tsx
    └── use-toast.ts
```

---

## Lo que hay que construir: Flujo completo de 6 pasos

El flujo actual tiene 3 pasos en `NewAudit.tsx`. Hay que rediseñar completamente a un flujo de **6 pasos** que cubra todo el proceso desde contexto del cliente hasta ejecución de la auditoría.

### PASO 1: Contexto del cliente
**Ruta:** `/audit/new` (step 0)

El usuario ingresa información sobre el cliente/cuenta que va a auditar:

| Campo | Tipo | Requerido | Ejemplo |
|---|---|---|---|
| Nombre del cliente | text input | Sí | "UTP - Universidad Tecnológica del Perú" |
| Rubro / Industria | select dropdown | Sí | Educación superior, E-commerce, Fintech, SaaS, Retail, Salud, Inmobiliaria, Turismo, Otro |
| Objetivo de negocio principal | textarea | Sí | "Incrementar matrícula de nuevos alumnos en pregrado" |
| Objetivo de conversión digital principal | select + text | Sí | Lead (formulario), Compra, Registro, Descarga app, Llamada, Otro (especificar) |
| Tipo de análisis | radio/select | Sí | "Auditoría completa" (evalúa todos los workstreams) / "Auditoría focalizada" (selección manual de workstreams) |

**Diseño:** Card limpia con formulario, espaciado generoso, labels claros. El contexto ingresado aquí se pasará al agente LLM para personalizar sus evaluaciones.

### PASO 2: Tipo de auditoría
**Ruta:** `/audit/new` (step 1)

El usuario elige qué capa quiere auditar:

| Capa | Estado MVP | Descripción |
|---|---|---|
| **Back** | 🔒 Próximamente | Fundamentos: tracking, atribución, infraestructura (GA4 & GTM) |
| **Middle** | ✅ Disponible | Estrategia operativa: keywords, bidding, estructura, audiencias |
| **Front** | 🔒 Próximamente | Creatividad y mensaje: assets, copy, landing pages |

**Diseño:** 3 cards grandes con icono, título, descripción. Las opciones "Próximamente" tienen overlay gris con badge. Solo "Middle" es clickeable.

### PASO 3: Plataforma
**Ruta:** `/audit/new` (step 2)

El usuario elige la plataforma publicitaria:

| Plataforma | Estado MVP | Icono |
|---|---|---|
| **Google Ads** | ✅ Disponible | Logo Google Ads (emoji/SVG) |
| **Meta Ads** | 🔒 Próximamente | Logo Meta |
| **TikTok Ads** | 🔒 Próximamente | Logo TikTok |
| **DV360** | 🔒 Próximamente | Logo DV360 |

**Diseño:** Grid de 4 cards. Solo Google Ads activa. Las demás con badge "Próximamente".

**Nota:** Si en el futuro el usuario elige "Back" en paso 2, este paso muestra GA4 & GTM en vez de las plataformas de ads.

### PASO 4: Carga de archivos
**Ruta:** `/audit/new` (step 3)

**Este es el paso más crítico.** El usuario debe subir los archivos exportados desde Google Ads que el agente necesita para evaluar cada workstream.

#### Archivos requeridos para Middle Layer — Google Ads

| # | Archivo | Formato esperado | Workstreams que alimenta | Qué evalúa el agente |
|---|---|---|---|---|
| 1 | **Informe de rendimiento de campaña** (debe incluir columnas de objetivo de conversión y tipo de estrategia de oferta) | CSV/XLSX | WS1 (Arquitectura), WS3 (Rol por canal), WS4 (Distribución inversión), WS5 (Estrategia puja), WS12 (Smart Bidding), WS15 (Readiness) | Inventario de campañas, tipos, objetivos, pujas, distribución de budget, coherencia estructural |
| 2 | **Informe de palabras clave de búsqueda** | CSV/XLSX | WS6 (Keywords), WS7 (Match types), WS8 (Estructura campañas/AG) | Keywords activas, match types, distribución, agrupación en AGs, consistencia |
| 3 | **Informe de términos de búsqueda** | CSV/XLSX | WS9 (Search terms) | Términos capturados, canibalización, patrones de baja intención |
| 4 | **Informe de palabras clave negativas** | CSV/XLSX | WS9 (Search terms) | Cobertura de negativas, estrategia de exclusión |
| 5 | **Informe de historial de cambios** | CSV/XLSX | WS5 (Estrategia puja), WS13 (Learning governance) | Frecuencia de cambios, pausas, resets de learning |
| 6 | **Informe de grupos de recursos — Search** | CSV/XLSX | WS8 (Estructura AG), WS10 (Alineación mensaje), WS14 (Assets) | Assets de anuncios RSA, coherencia mensaje-intención |
| 7 | **Informe de grupos de recursos — PMax** | CSV/XLSX | WS14 (Assets) | Assets PMax, calidad, variedad |
| 8 | **Informe de grupos de recursos — Demand Gen** | CSV/XLSX | WS14 (Assets) | Assets Demand Gen |

**Diseño del uploader:**
- Lista de archivos requeridos como cards individuales
- Cada card muestra: nombre del archivo, descripción de qué contiene, formatos aceptados (.csv, .xlsx, .xls), estado (pendiente/cargado/error)
- Drag & drop zone en cada card O botón "Seleccionar archivo"
- Al cargar un archivo: mostrar nombre del archivo, tamaño, ícono de check verde
- Indicar cuáles son **obligatorios** (archivos 1-5) y cuáles **opcionales** (archivos 6-8 — si no se cargan, esos workstreams se evalúan con data limitada)
- Validación: no dejar avanzar si faltan los obligatorios
- **Tooltip/info** en cada archivo explicando cómo exportarlo desde Google Ads (ej: "Ve a Google Ads → Campañas → Columnas → Agregar: Objetivo de conversión, Estrategia de oferta → Descargar")

**UX del upload:**
```
┌─────────────────────────────────────────────────────────┐
│ 📊 Informe de rendimiento de campaña           REQUERIDO │
│ Incluye columnas: objetivo de conversión, estrategia    │
│ de oferta, impresiones, clics, conversiones, costo      │
│                                                         │
│  ┌───────────────────────────────────────┐              │
│  │  📁 Arrastra archivo aquí o [Examinar] │              │
│  │     .csv .xlsx .xls                    │              │
│  └───────────────────────────────────────┘              │
│                                                         │
│  ℹ️ ¿Cómo exportar este archivo?                        │
└─────────────────────────────────────────────────────────┘

(después de cargar)

┌─────────────────────────────────────────────────────────┐
│ 📊 Informe de rendimiento de campaña           REQUERIDO │
│ ✓ campaign_performance_utp.csv (245 KB)       [✕ Quitar]│
│ Alimenta: Arquitectura, Rol por canal, Distribución...  │
└─────────────────────────────────────────────────────────┘
```

### PASO 5: Resumen y confirmación
**Ruta:** `/audit/new` (step 4)

Muestra un resumen completo antes de ejecutar:

**Sección 1 — Contexto del cliente:**
- Nombre, rubro, objetivo de negocio, objetivo de conversión, tipo de análisis

**Sección 2 — Configuración:**
- Capa: Middle
- Plataforma: Google Ads
- Archivos cargados: lista con nombre y tamaño de cada uno

**Sección 3 — Workstreams a ejecutar (14):**
Grid de 2 columnas con los 14 workstreams de Middle Google Ads:

| # | Workstream |
|---|---|
| 1 | Arquitectura general de Google Ads |
| 2 | Definición de rol por canal |
| 3 | Distribución estratégica de inversión |
| 4 | Estrategia de puja a nivel estructural |
| 5 | Estrategia de keywords e intención |
| 6 | Uso de match types y control de expansión |
| 7 | Estructura de campañas y ad groups (Search) |
| 8 | Gestión de términos de búsqueda |
| 9 | Alineación mensaje — intención — negocio |
| 10 | Uso estratégico de Smart Bidding |
| 11 | Gestión del learning y estabilidad operativa |
| 12 | Uso de automatización y señales |
| 13 | Optimización de assets y señales creativas |
| 14 | Readiness para escalar inversión |

Si el usuario eligió "Auditoría focalizada" en paso 1, solo se muestran los workstreams seleccionados.

**Botones:** "Atrás" + "▶ Ejecutar auditoría" (botón grande azul primario)

### PASO 6: Ejecución y progreso
**Ruta:** `/audit/:id/running`

Después de ejecutar, muestra el progreso en tiempo real:

**Header:** "Auditando Google Ads — Middle Layer" + nombre del cliente + fecha

**Progress bar:** Avanza conforme se procesan los archivos y workstreams

**Mensajes de progreso** (simulados por ahora, reales cuando conectemos backend):
1. "Procesando Informe de rendimiento de campaña..."
2. "Identificando estructura de campañas (X campañas activas)..."
3. "Procesando Informe de palabras clave (X keywords activas)..."
4. "Analizando distribución de match types..."
5. "Procesando Informe de términos de búsqueda (X términos)..."
6. "Detectando canibalización entre campañas..."
7. "Procesando historial de cambios..."
8. "Evaluando estabilidad del learning period..."
9. "Analizando assets y señales creativas..."
10. "Calculando scores por workstream..."
11. "Generando hallazgos y recomendaciones..."
12. "Construyendo scorecard final..."

**Grid de workstreams:** Muestra los 14 workstreams con estado:
- ⏳ Pendiente (gris)
- 🔄 En proceso (azul, animación)
- ✅ Completado (verde)

**Al completar:** Botón "Ver scorecard" aparece

---

## 14 Workstreams de Middle Layer — Google Ads (datos para mock)

Estos son los workstreams exactos del framework DEC. Usar como datos mock para el scorecard:

```typescript
interface WorkstreamDefinition {
  id: number;
  name: string;                    // Nombre completo del workstream
  shortName: string;               // Nombre corto para la tabla
  criterion: string;               // Qué evalúa
  objective: string;               // Objetivo del workstream
  activities: string[];            // Actividades detalladas que realiza
  requiredFiles: string[];         // Archivos que necesita (por nombre)
}
```

| # | name | shortName | criterion | objective |
|---|---|---|---|---|
| 1 | Arquitectura general de Google Ads | Account Architecture | Diseño de cuentas | Validar si la estructura actual es lógica, escalable y alineada a los objetivos de negocio |
| 2 | Definición de rol por canal | Channel Roles | Rol por canal | Evaluar si cada solución Google tiene un rol claro dentro del funnel |
| 3 | Distribución estratégica de inversión | Budget Distribution | Distribución de inversión | Validar si el budget allocation responde a intención y rol, no a inercia histórica |
| 4 | Estrategia de puja a nivel estructural | Bid Strategy | Estrategia de puja | Evaluar si la lógica de puja acompaña el objetivo del negocio |
| 5 | Estrategia de keywords e intención | Keywords & Intent | Keywords e intención | Evaluar si la cobertura de keywords responde a intención real y a objetivos de negocio |
| 6 | Uso de match types y control de expansión | Match Types | Tipos de concordancia | Validar si el uso de match types permite capturar intención sin perder control |
| 7 | Estructura de campañas y ad groups (Search) | Campaign Structure | Estructura campañas/AG | Evaluar si la estructura facilita relevancia, lectura y optimización por intención |
| 8 | Gestión de términos de búsqueda | Search Terms | Gestión de términos | Evaluar si existe control real de la demanda capturada |
| 9 | Alineación mensaje — intención — negocio | Message Alignment | Alineación mensaje | Validar que el mensaje publicitario acompañe la intención capturada |
| 10 | Uso estratégico de Smart Bidding | Smart Bidding | Estrategia de puja automática | Evaluar madurez en el uso de pujas automáticas |
| 11 | Gestión del learning y estabilidad operativa | Learning Governance | Estabilidad de modelos | Validar si la operación diaria respeta los ciclos de aprendizaje de la IA |
| 12 | Uso de automatización y señales | Automation & Signals | Automatización | Evaluar si la automatización se usa de forma estratégica |
| 13 | Optimización de assets y señales creativas | Assets & Creative | Assets y creativos | Validar si los assets permiten diferenciar intención y calidad |
| 14 | Readiness para escalar inversión | Readiness | Readiness para escalar | Determinar capacidad incremental de inversión sin perder control |

### Actividades detalladas por workstream (para el agente/prompt)

**WS1 — Arquitectura general:**
- Inventario completo de campañas activas por tipo y objetivo
- Análisis de cómo se agrupan las campañas (por programa, carrera, intención, ubicación, etc.)
- Identificación de duplicidades estructurales y exceso de micro-campañas
- Detección de fragmentación que limite aprendizaje de IA

**WS2 — Rol por canal:**
- Análisis del rol actual de Search, Performance Max, Demand Gen y Youtube
- Evaluación de coherencia entre tipo de campaña y etapa del funnel
- Identificación de campañas que persiguen el mismo objetivo desde distintos canales

**WS3 — Distribución de inversión:**
- Revisión de mix de inversión por canal
- Identificación de campañas con presupuesto insuficiente
- Detección de sobre-financiamiento de canales

**WS4 — Estrategia de puja:**
- Revisión de estrategias de puja por tipo de campaña
- Análisis de consistencia entre campañas comparables
- Identificación de cambios frecuentes que reinician aprendizaje

**WS5 — Keywords e intención:**
- Revisión de keywords activas por campaña y tipo de intención (marca, genérico, programas, ubicación)
- Clasificación de keywords por nivel de intención (alta / media / baja)
- Identificación de vacíos de cobertura o exceso de términos poco relevantes

**WS6 — Match types:**
- Análisis de distribución de match types (Exact, Phrase, Broad)
- Evaluación de coherencia entre match type y objetivo de campaña

**WS7 — Estructura campañas/AG:**
- Revisión de agrupación de keywords en campañas y ad groups
- Evaluación de consistencia entre keywords, anuncios y landing

**WS8 — Search terms:**
- Revisión de términos de búsqueda
- Identificación de patrones recurrentes de baja intención
- Análisis del uso estratégico (o ausencia) de negativas

**WS9 — Alineación mensaje:**
- Análisis de anuncios por tipo de campaña
- Coherencia entre promesa, intención del usuario y programa/landing

**WS10 — Smart Bidding:**
- Revisión de estrategias de puja activas por tipo de campaña
- Evaluación de consistencia entre campañas
- Identificación de cambios frecuentes o "resets" de estrategia

**WS11 — Learning governance:**
- Análisis de frecuencia y tipo de cambios (presupuesto, puja, estructura)
- Identificación de patrones que reinician learning

**WS12 — Automatización y señales:**
- Revisión de uso de automatización (PMax, broad, assets automáticos, señales)
- Evaluación de alineación entre señales avanzadas disponibles (valor, offline) y la estrategia de puja activa

**WS13 — Assets y creativos:**
- Revisión de cantidad, variedad y enfoque de assets
- Evaluación de mensajes calificadores vs genéricos

**WS14 — Readiness:**
- Evaluación integrada de puja, estabilidad, automatización y assets
- Evaluación de condiciones estructurales para experimentación avanzada

---

## Mapping archivo — workstream (para el backend/agente)

Cuando el agente procesa los archivos, esta es la relación:

```
Informe de rendimiento de campaña → WS1, WS2, WS3, WS4, WS10, WS14
Informe de palabras clave         → WS5, WS6, WS7
Informe de términos de búsqueda   → WS8
Informe de palabras clave negat.  → WS8
Informe de historial de cambios   → WS4, WS11
Informe de grupos de recursos (S) → WS7, WS9, WS13
Informe de grupos de recursos (P) → WS13
Informe de grupos de recursos (DG)→ WS13
```

---

## Scorecard output (mantener estructura actual + mejoras)

El scorecard ya existe en `AuditScorecard.tsx`. Mantener la estructura pero con estas mejoras:

### KPIs dinámicos
Los KPIs del header deben calcularse a partir de los archivos subidos. Para el MVP con mock data, mantener los actuales pero preparar la estructura para datos reales.

### Scorecard table
Mantener la tabla actual con columnas: #, Dominio, Criterio, Score, Estado Actual (From), Estado Objetivo (To), Hallazgo, expand arrow.

### Workstream detail (expandible)
Al hacer clic en un workstream, expandir mostrando:
- **Detalle del hallazgo:** Párrafo narrativo del agente
- **Evidencia:** Datos específicos que sustentan el hallazgo
- **Recomendación:** Acción sugerida
- **Estado Actual (From):** Box con estado actual
- **Estado Objetivo (To):** Box con estado objetivo (highlighted en azul)

### Hallazgos críticos
Sección al final del scorecard con los hallazgos más graves, clasificados por severidad (CRÍTICO / REVISAR / OK).

---

## Diseño y estilos

### Design system de Luis (aplicar en todo)

**Principios:** Minimalista, analítico, sofisticado, ejecutivo. Nunca recargado.

**Paleta:**
- Background: `#FFFFFF` (principal), `#F8F9FC` (cards), `#EEF1F8` (alt)
- Brand: `#1A56DB` (azul primario), `#3B82F6` (azul secundario), `#F97316` (naranja acento)
- Text: `#111827` (títulos), `#374151` (cuerpo), `#6B7280` (muted)
- Border: `#DDE1EF`
- Success: `#059669`, Warning: `#D97706`, Error: `#DC2626`

**Reglas estrictas:**
- Naranja solo para: hallazgos críticos, CTAs primarios, insights clave (máx 2-3 por vista)
- Azul para: navegación, botones, links, KPI highlights
- Cards: `bg-secondary`, `border`, `rounded-xl`, `shadow-sm`
- Gradiente brand: `linear-gradient(90deg, #1A56DB 0%, #3B82F6 60%, #F97316 100%)` — solo en barras de progreso y separadores

**El proyecto ya usa Tailwind + shadcn/ui.** No cambiar el sistema de componentes UI, solo aplicar la paleta de colores del design system en `tailwind.config.ts` o via CSS variables en `index.css`.

---

## Rutas del router

Actualizar `App.tsx` con estas rutas:

```
/                        → Redirect a /login
/login                   → Login page
/dashboard               → Dashboard principal
/audit/new               → Wizard de nueva auditoría (6 pasos internos con state)
/audit/:id/running       → Progreso de ejecución
/audit/:id/scorecard     → Scorecard de resultados
/accounts                → Placeholder (próximamente)
/audits                  → Lista de auditorías históricas (próximamente)
/settings                → Settings (próximamente)
```

---

## Estado global y data flow

Para el MVP, todo el estado se maneja con React state local + context. No se necesita Redux ni Zustand aún.

```typescript
// Estructura del state de una auditoría
interface AuditConfig {
  // Paso 1: Contexto
  clientName: string;
  industry: string;
  businessObjective: string;
  conversionObjective: string;
  analysisType: 'complete' | 'focused';
  selectedWorkstreams?: number[];  // Solo si analysisType === 'focused'

  // Paso 2: Tipo
  layer: 'back' | 'middle' | 'front';

  // Paso 3: Plataforma
  platform: 'google_ads' | 'meta_ads' | 'tiktok_ads' | 'dv360';

  // Paso 4: Archivos
  files: UploadedFile[];
}

interface UploadedFile {
  id: string;
  fileKey: string;       // identificador del tipo de archivo
  fileName: string;      // nombre real del archivo subido
  fileSize: number;      // bytes
  file: File;            // referencia al File object
  status: 'pending' | 'uploaded' | 'error';
}

// Los fileKeys para Google Ads Middle:
type GoogleAdsMiddleFileKey =
  | 'campaign_performance'       // Informe de rendimiento de campaña
  | 'keywords'                   // Informe de palabras clave de búsqueda
  | 'search_terms'               // Informe de términos de búsqueda
  | 'negative_keywords'          // Informe de palabras clave negativas
  | 'change_history'             // Informe de historial de cambios
  | 'asset_groups_search'        // Informe de grupos de recursos - Search
  | 'asset_groups_pmax'          // Informe de grupos de recursos - PMax
  | 'asset_groups_demand_gen';   // Informe de grupos de recursos - Demand Gen
```

---

## Instrucciones de implementación paso a paso

### Fase 1: Reestructurar NewAudit.tsx
1. Reemplazar el wizard actual de 3 pasos por uno de 5 pasos (el paso 6 es otra ruta)
2. Crear un stepper visual más claro con 5 dots/steps
3. Cada step es un componente separado dentro de `NewAudit.tsx` o extraído como componente

### Fase 2: Implementar paso de carga de archivos
1. Crear componente `FileUploadCard` reutilizable
2. Implementar drag & drop con `onDragOver`/`onDrop` nativo (no necesitar librería extra)
3. Validar formatos (.csv, .xlsx, .xls)
4. Mostrar estado de cada archivo (pendiente/cargado/error)
5. Separar archivos obligatorios vs opcionales visualmente

### Fase 3: Implementar paso de contexto del cliente
1. Formulario con validación (los campos requeridos no pueden estar vacíos)
2. Select de industria con opciones predefinidas
3. Textarea para objetivo de negocio
4. Radio buttons para tipo de análisis

### Fase 4: Mejorar AuditRunning.tsx
1. Agregar mensajes de progreso que reflejen el procesamiento de archivos
2. Mostrar qué archivo se está procesando en cada momento
3. Mejorar la animación y el feedback visual

### Fase 5: Mantener y pulir AuditScorecard.tsx
1. El scorecard actual está bien. Mantener estructura
2. Agregar botón para volver al dashboard
3. Asegurar que los datos mock sean coherentes con los 14 workstreams definidos arriba
4. Actualizar `mock-data.ts` para usar los nombres correctos de workstreams del Excel

### Fase 6: Mejorar Dashboard.tsx
1. Eliminar lógica de "cuentas conectadas" (esto es para la versión API)
2. En su lugar, mostrar "Clientes" registrados y sus auditorías
3. Botón principal: "Nueva auditoría manual"
4. Tabla de auditorías recientes con link al scorecard

---

## Archivos a crear/modificar

### Archivos a CREAR:
```
src/components/FileUploadCard.tsx    → Componente de upload individual
src/components/StepIndicator.tsx     → Stepper visual mejorado
src/components/ClientContextForm.tsx → Formulario de contexto (paso 1)
src/components/LayerSelector.tsx     → Selector de capa (paso 2)
src/components/PlatformSelector.tsx  → Selector de plataforma (paso 3)
src/components/FileUploadStep.tsx    → Paso de carga de archivos (paso 4)
src/components/AuditSummary.tsx      → Resumen pre-ejecución (paso 5)
src/lib/audit-config.ts             → Tipos y constantes de configuración
src/lib/workstream-definitions.ts   → Definiciones de los 14 workstreams
src/lib/file-requirements.ts        → Definiciones de archivos requeridos por plataforma/capa
src/contexts/AuditContext.tsx        → Context para compartir estado de auditoría entre pasos
```

### Archivos a MODIFICAR:
```
src/pages/NewAudit.tsx              → Rediseñar a 5 pasos
src/pages/AuditRunning.tsx          → Mejorar mensajes de progreso
src/pages/Dashboard.tsx             → Adaptar a versión manual
src/lib/mock-data.ts                → Actualizar con datos correctos
src/App.tsx                         → Actualizar rutas si necesario
src/index.css                       → Agregar CSS variables del design system
```

### Archivos que NO tocar:
```
src/components/ui/*                 → shadcn/ui components
src/pages/Login.tsx                 → OK como está
src/pages/AuditScorecard.tsx        → Solo ajustes menores
src/components/ScoreIndicator.tsx   → OK como está
src/components/KPICard.tsx          → OK como está
src/components/WorkstreamRow.tsx    → OK como está
src/components/SeverityBadge.tsx    → OK como está
```

---

## Convenciones de código

- TypeScript estricto — interfaces para todo
- Componentes funcionales con hooks
- Nombres de componentes en PascalCase
- Nombres de archivos igual que el componente
- Usar `cn()` de `lib/utils` para clases condicionales
- Imports con alias `@/` (ya configurado en tsconfig)
- shadcn/ui components importados desde `@/components/ui/*`
- Lucide icons importados desde `lucide-react`
- No crear archivos CSS separados — todo con Tailwind classes
- Español para labels/textos de UI que ve el usuario
- Inglés para código, variables, tipos, interfaces

---

## Próximas fases (no implementar ahora, solo tener en cuenta en la arquitectura)

1. **Backend real:** Node.js/Express que recibe los archivos, los parsea y envía al agente LLM
2. **Agente LLM:** Anthropic API (Claude) que recibe los datos parseados + contexto del cliente y genera scores, hallazgos, recomendaciones
3. **Otras plataformas:** Meta Ads, TikTok Ads, DV360 — misma estructura, diferentes archivos y workstreams
4. **Back Layer:** GA4 + GTM — archivos y workstreams completamente diferentes
5. **Front Layer:** Assets, landing pages — workstreams diferentes
6. **Export PDF:** Generación de reporte PDF del scorecard
7. **Historial:** Persistencia de auditorías anteriores para comparar evolución
