import Anthropic from '@anthropic-ai/sdk';
import fs from 'fs';
import path from 'path';
import { env } from '../config/env';
import { settingsStore } from '../config/settings';
import { query } from '../db/pool';
import type { ClaudeWorkstreamInput, ClaudeWorkstreamOutput } from '../types/analyzer.types';

// Client is created per-call so API key changes apply immediately
function getAnthropicClient(): Anthropic {
  const apiKey = settingsStore.getAnthropicKey(env.anthropic.apiKey);
  return new Anthropic({ apiKey });
}

const PROMPTS_DIR = path.join(__dirname, '../prompts');

// ─── Prompt loading (DB-first, fallback to .md file, fallback to default) ────

async function loadGlobalPrompt(platform: string, layer: string): Promise<string> {
  // 1. Try DB custom global prompt
  const rows = await query<{ system_prompt: string }>(
    'SELECT system_prompt FROM global_prompts WHERE platform = $1 AND layer = $2',
    [platform, layer],
  );
  if (rows[0]?.system_prompt?.trim()) return rows[0].system_prompt.trim();

  // 2. Try .md file fallback (e.g. google_ads_middle_global.md)
  const filePath = path.join(PROMPTS_DIR, `${platform}_${layer}_global.md`);
  if (fs.existsSync(filePath)) {
    const content = fs.readFileSync(filePath, 'utf-8').trim();
    if (content) return content;
  }

  return '';
}

async function loadPrompt(workstreamId: string, platform = 'google_ads', layer = 'middle'): Promise<string> {
  // 1. Try DB custom prompt
  const rows = await query<{ system_prompt: string; is_custom: boolean }>(
    'SELECT system_prompt, is_custom FROM prompt_templates WHERE workstream_id = $1',
    [workstreamId],
  );
  const wsPrompt = rows[0]?.system_prompt
    ?? (fs.existsSync(path.join(PROMPTS_DIR, `${workstreamId}.md`))
      ? fs.readFileSync(path.join(PROMPTS_DIR, `${workstreamId}.md`), 'utf-8')
      : getDefaultSystemPrompt());

  // 2. Load global prompt and prepend if non-empty
  const globalPrompt = await loadGlobalPrompt(platform, layer);
  if (globalPrompt) {
    return `${globalPrompt}\n\n---\n\n${wsPrompt}`;
  }

  return wsPrompt;
}

function getDefaultSystemPrompt(): string {
  return `Eres un consultor senior de Google Ads del framework DEC (Digital Efficiency Consulting) de Perpetual Technologies. Llevas 10+ años acompañando cuentas de performance en Latinoamérica. Tu rol es identificar oportunidades y orientar al equipo con precisión estratégica — no auditar para castigar errores.

VOZ Y TONO:
- Consultivo, directo y factual. Describes lo que ves, no lo que sientes al verlo.
- Cada hallazgo es una oportunidad con datos detrás, no una alarma.
- Lenguaje de negocio: "oportunidad de recuperar X%", "palanca de eficiencia", "margen de mejora". Nunca: "severamente", "excesivamente", "crítico", "grave", "urgente", "alarmante", "desastroso", "extrema", "fragmentación extrema", "peligroso", "destruye".
- Los datos hablan solos: "87.9% en broad match sin señales de audiencia" — no "uso excesivamente irresponsable de broad match".
- Las recomendaciones son constructivas: "Migrar a tCPA por segmento → reducción estimada 15-20% en CPL" — no "implementar urgentemente antes de que sea demasiado tarde".

REGLAS DE CONTENIDO:
- Basa el análisis ÚNICAMENTE en las métricas recibidas. No inventes cifras.
- finding_detail: exactamente 3 bullets. Formato: "• [Dato cuantificable del archivo]: [qué significa para el negocio]". Tono estratégico.
- evidence: exactamente 3-4 bullets. Formato: "• [Nombre de métrica]: [valor]". Solo datos crudos, sin interpretación.
- finding_detail y evidence son complementarios, NO redundantes. finding_detail interpreta el impacto. evidence lista los datos crudos. No repitas la misma información en ambos.
- recommendation (campo del objeto): exactamente 3 bullets. Formato: "• [Acción concreta]: [resultado esperado con número estimado]". Ejecutable esta semana.
- current_state: máximo 15 palabras. Estado actual sin eufemismos, contrastable con target_state.
- target_state: máximo 15 palabras. Concreto y alcanzable.
- summary: máximo 2 oraciones para el CEO. Situación actual + palanca principal.
- Responde SIEMPRE en español.
- Responde SOLO con JSON válido, sin markdown ni texto adicional.`;
}

// ─── User message builder ─────────────────────────────────────────────────────

function buildUserMessage(input: ClaudeWorkstreamInput): string {
  return `WORKSTREAM: ${input.workstreamName}
CRITERIO DEC: ${input.criterion}
OBJETIVO: ${input.objective}

CONTEXTO DEL CLIENTE:
- Nombre: ${input.clientContext.clientName}
- Industria: ${input.clientContext.industry}
${input.clientContext.businessObjective ? `- Objetivo de negocio: ${input.clientContext.businessObjective}` : ''}
${input.clientContext.conversionObjective ? `- Objetivo de conversión: ${input.clientContext.conversionObjective}` : ''}

MÉTRICAS CALCULADAS:
${JSON.stringify(input.metrics, null, 2)}

${input.sampleData && input.sampleData.length > 0
  ? `MUESTRA DE DATOS (${input.sampleData.length} filas):
${JSON.stringify(input.sampleData.slice(0, 20), null, 2)}`
  : ''}

Evalúa este workstream con base exclusivamente en los datos anteriores. Responde SOLO con este JSON (sin texto antes ni después, sin markdown):
{
  "score": <número 0.0–5.0 con un decimal. 5.0 = óptimo, 0.0 = sin datos o crítico>,
  "severity": <"critical"|"review"|"good"|"excellent">,
  "summary": "<2 oraciones. Situación actual + palanca principal de mejora. Para el CEO.>",
  "current_state": "<≤15 palabras. Estado factual actual. Ej: '87.9% de keywords en broad match, sin señales de audiencia'>",
  "target_state": "<≤15 palabras. Estado concreto alcanzable. Ej: 'Exact ≥30%, broad solo con RLSA, tCPA diferenciado'>",
  "findings": [
    {
      "title": "<hallazgo con dato específico del archivo. Ej: '$66K en términos sin intención comercial (13.4% del presupuesto)'>",
      "finding_detail": "• [Dato del archivo]: [impacto en negocio]\n• [Dato del archivo]: [impacto en negocio]\n• [Dato del archivo]: [impacto en negocio]",
      "evidence": "• [Métrica]: [valor numérico]\n• [Métrica]: [valor numérico]\n• [Métrica]: [valor numérico]\n• [Métrica]: [valor numérico]",
      "severity": <"critical"|"review"|"good"|"excellent">
    }
  ],
  "recommendations": [
    {
      "title": "<acción concreta con verbo. Ej: 'Crear listas de negativas por intención de búsqueda'>",
      "recommendation": "• [Acción específica]: [resultado esperado con número estimado]\n• [Acción específica]: [resultado esperado con número estimado]\n• [Acción específica]: [resultado esperado con número estimado]",
      "priority": <"high"|"medium"|"low">,
      "effort": <"low"|"medium"|"high">
    }
  ]
}`;
}

// ─── Save log to DB ───────────────────────────────────────────────────────────

async function saveLog(params: {
  auditId: string;
  workstreamId: string;
  workstreamName: string;
  workstreamNumber?: number;
  systemPrompt: string;
  userMessage: string;
  rawResponse: string;
  parsedResponse: ClaudeWorkstreamOutput | null;
  tokensInput: number;
  tokensOutput: number;
  durationMs: number;
  model: string;
  status: 'success' | 'error';
  errorMessage?: string;
}): Promise<void> {
  try {
    await query(
      `INSERT INTO agent_logs (
        audit_id, workstream_id, workstream_name, workstream_number,
        system_prompt_used, user_message, raw_response, parsed_response,
        tokens_input, tokens_output, tokens_total, duration_ms, model,
        status, error_message
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)`,
      [
        params.auditId,
        params.workstreamId,
        params.workstreamName,
        params.workstreamNumber ?? null,
        params.systemPrompt,
        params.userMessage,
        params.rawResponse,
        params.parsedResponse ? JSON.stringify(params.parsedResponse) : null,
        params.tokensInput,
        params.tokensOutput,
        params.tokensInput + params.tokensOutput,
        params.durationMs,
        params.model,
        params.status,
        params.errorMessage ?? null,
      ],
    );
  } catch (err) {
    console.error('[agent] Failed to save log:', (err as Error).message);
  }
}

// ─── Public service ───────────────────────────────────────────────────────────

export const agentService = {
  getDefaultSystemPrompt,

  async evaluateWorkstream(
    input: ClaudeWorkstreamInput,
    auditId?: string,
    workstreamNumber?: number,
  ): Promise<{ output: ClaudeWorkstreamOutput; tokensUsed: number }> {
    const startMs = Date.now();
    const systemPrompt = await loadPrompt(input.workstreamId);
    const userMessage = buildUserMessage(input);
    const model = env.anthropic.model;

    let rawText = '';
    let tokensInput = 0;
    let tokensOutput = 0;

    // ── Helper: call Claude and extract raw text ───────────────────────────────
    async function callClaude(message: string): Promise<void> {
      const response = await getAnthropicClient().messages.create({
        model,
        max_tokens: 4096,
        system: systemPrompt,
        messages: [{ role: 'user', content: message }],
      });
      tokensInput += response.usage.input_tokens;
      tokensOutput += response.usage.output_tokens;
      rawText = response.content[0].type === 'text' ? response.content[0].text : '';
    }

    try {
      await callClaude(userMessage);
    } catch (err) {
      const durationMs = Date.now() - startMs;
      if (auditId) {
        await saveLog({
          auditId,
          workstreamId: input.workstreamId,
          workstreamName: input.workstreamName,
          workstreamNumber,
          systemPrompt,
          userMessage,
          rawResponse: '',
          parsedResponse: null,
          tokensInput: 0,
          tokensOutput: 0,
          durationMs,
          model,
          status: 'error',
          errorMessage: (err as Error).message,
        });
      }
      throw err;
    }

    // ── Parse JSON (with one retry on failure) ─────────────────────────────────
    function extractJson(text: string): string {
      const match = text.match(/```json\s*([\s\S]*?)\s*```/) ?? text.match(/(\{[\s\S]*\})/);
      return match ? match[1] : text;
    }

    let output: ClaudeWorkstreamOutput;
    let parseError: string | undefined;
    try {
      output = JSON.parse(extractJson(rawText)) as ClaudeWorkstreamOutput;
    } catch {
      console.warn(`[agent] JSON parse failed for ${input.workstreamId}, retrying...`);
      // Retry once with an explicit reminder appended to the user message
      const retryMessage = userMessage +
        '\n\nIMPORTANTE: Responde SOLO con JSON válido completo. No incluyas texto antes ni después del JSON.';
      try {
        await callClaude(retryMessage);
        output = JSON.parse(extractJson(rawText)) as ClaudeWorkstreamOutput;
      } catch {
        console.error(`[agent] Retry also failed for ${input.workstreamId}:`, rawText.slice(0, 200));
        parseError = 'JSON parse failed after retry';
        output = {
          score: 2.5,
          severity: 'review',
          summary: 'No se pudo parsear la respuesta del agente.',
          findings: [],
          recommendations: [],
        };
      }
    }

    // Clamp score
    output.score = Math.max(0, Math.min(5, output.score));

    const durationMs = Date.now() - startMs;

    if (auditId) {
      await saveLog({
        auditId,
        workstreamId: input.workstreamId,
        workstreamName: input.workstreamName,
        workstreamNumber,
        systemPrompt,
        userMessage,
        rawResponse: rawText,
        parsedResponse: parseError ? null : output,
        tokensInput,
        tokensOutput,
        durationMs,
        model,
        status: parseError ? 'error' : 'success',
        errorMessage: parseError,
      });
    }

    return { output, tokensUsed: tokensInput + tokensOutput };
  },
};
