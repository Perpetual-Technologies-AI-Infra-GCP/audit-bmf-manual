import { useState, useEffect } from 'react';
import { ChevronDown, ChevronRight, CheckCircle2, XCircle, Clock, Zap } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { agentApi, type AgentLogSummary, type AgentLogDetail } from '@/lib/agent-api';

interface Props {
  auditId: string;
}

function ms(n: number | null): string {
  if (n == null) return '—';
  if (n < 1000) return `${n}ms`;
  return `${(n / 1000).toFixed(1)}s`;
}

function tokens(n: number | null): string {
  return n == null ? '—' : n.toLocaleString();
}

function LogRow({ log, auditId }: { log: AgentLogSummary; auditId: string }) {
  const [open, setOpen] = useState(false);
  const [detail, setDetail] = useState<AgentLogDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeSection, setActiveSection] = useState<'system' | 'user' | 'response'>('system');

  async function toggle() {
    if (!open && !detail) {
      setLoading(true);
      try {
        const d = await agentApi.getLogDetail(auditId, log.workstream_id);
        setDetail(d);
      } catch {
        // ignore
      } finally {
        setLoading(false);
      }
    }
    setOpen((v) => !v);
  }

  const isError = log.status === 'error';

  return (
    <div className="border rounded-lg overflow-hidden">
      <button
        onClick={toggle}
        className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-muted/40 transition-colors"
      >
        <span className="text-muted-foreground w-5 text-xs font-mono shrink-0">
          {log.workstream_number ?? '—'}
        </span>
        {isError
          ? <XCircle className="w-4 h-4 text-destructive shrink-0" />
          : <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" />}
        <span className="flex-1 text-sm font-medium truncate">{log.workstream_name}</span>
        <span className="text-xs text-muted-foreground font-mono shrink-0 flex items-center gap-1">
          <Zap className="w-3 h-3" /> {tokens(log.tokens_total)}
        </span>
        <span className="text-xs text-muted-foreground font-mono shrink-0 flex items-center gap-1">
          <Clock className="w-3 h-3" /> {ms(log.duration_ms)}
        </span>
        {isError && (
          <Badge variant="destructive" className="text-xs shrink-0">Error</Badge>
        )}
        <span className="text-muted-foreground shrink-0">
          {open ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
        </span>
      </button>

      {open && (
        <div className="border-t bg-muted/20">
          {loading ? (
            <p className="text-xs text-muted-foreground p-4">Cargando...</p>
          ) : detail ? (
            <div>
              {/* Stats row */}
              <div className="flex gap-6 px-4 py-2 border-b text-xs text-muted-foreground">
                <span>Modelo: <span className="text-foreground font-mono">{detail.model ?? '—'}</span></span>
                <span>Input: <span className="text-foreground font-mono">{tokens(detail.tokens_input)}</span></span>
                <span>Output: <span className="text-foreground font-mono">{tokens(detail.tokens_output)}</span></span>
                <span>Total: <span className="text-foreground font-mono">{tokens(detail.tokens_total)}</span></span>
                <span>Duración: <span className="text-foreground font-mono">{ms(detail.duration_ms)}</span></span>
              </div>

              {/* Section tabs */}
              <div className="flex border-b">
                {(['system', 'user', 'response'] as const).map((s) => (
                  <button
                    key={s}
                    onClick={() => setActiveSection(s)}
                    className={`px-4 py-2 text-xs font-medium border-b-2 transition-colors ${
                      activeSection === s
                        ? 'border-primary text-primary'
                        : 'border-transparent text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {s === 'system' ? 'System Prompt' : s === 'user' ? 'User Message' : 'Respuesta'}
                  </button>
                ))}
              </div>

              <ScrollArea className="h-64">
                <pre className="text-xs font-mono p-4 whitespace-pre-wrap break-words leading-relaxed">
                  {activeSection === 'system' && detail.system_prompt_used}
                  {activeSection === 'user' && detail.user_message}
                  {activeSection === 'response' && (
                    detail.parsed_response
                      ? JSON.stringify(detail.parsed_response, null, 2)
                      : detail.raw_response
                  )}
                </pre>
              </ScrollArea>

              {isError && detail.error_message && (
                <div className="px-4 py-2 bg-destructive/10 border-t text-xs text-destructive font-mono">
                  {detail.error_message}
                </div>
              )}
            </div>
          ) : (
            <p className="text-xs text-destructive p-4">No se pudo cargar el detalle</p>
          )}
        </div>
      )}
    </div>
  );
}

export function AgentLogViewer({ auditId }: Props) {
  const [logs, setLogs] = useState<AgentLogSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    agentApi
      .getLogs(auditId)
      .then(setLogs)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [auditId]);

  if (loading) return <p className="text-sm text-muted-foreground">Cargando logs...</p>;
  if (error) return <p className="text-sm text-destructive">{error}</p>;
  if (logs.length === 0) return <p className="text-sm text-muted-foreground">No hay logs para esta auditoría aún.</p>;

  const totalTokens = logs.reduce((s, l) => s + (l.tokens_total ?? 0), 0);
  const totalDuration = logs.reduce((s, l) => s + (l.duration_ms ?? 0), 0);
  const errorCount = logs.filter((l) => l.status === 'error').length;

  return (
    <div className="space-y-4">
      {/* Summary */}
      <div className="grid grid-cols-3 gap-3">
        <div className="border rounded-lg p-3 text-center">
          <p className="text-2xl font-bold">{logs.length}</p>
          <p className="text-xs text-muted-foreground mt-0.5">Workstreams</p>
        </div>
        <div className="border rounded-lg p-3 text-center">
          <p className="text-2xl font-bold font-mono">{totalTokens.toLocaleString()}</p>
          <p className="text-xs text-muted-foreground mt-0.5">Tokens totales</p>
        </div>
        <div className="border rounded-lg p-3 text-center">
          <p className={`text-2xl font-bold ${errorCount > 0 ? 'text-destructive' : 'text-green-600'}`}>
            {errorCount > 0 ? errorCount : '✓'}
          </p>
          <p className="text-xs text-muted-foreground mt-0.5">{errorCount > 0 ? 'Errores' : 'Sin errores'}</p>
        </div>
      </div>

      <p className="text-xs text-muted-foreground">
        Tiempo total del agente: {totalDuration < 1000 ? `${totalDuration}ms` : `${(totalDuration / 1000).toFixed(1)}s`}
      </p>

      <div className="space-y-2">
        {logs.map((log) => (
          <LogRow key={log.id} log={log} auditId={auditId} />
        ))}
      </div>
    </div>
  );
}
