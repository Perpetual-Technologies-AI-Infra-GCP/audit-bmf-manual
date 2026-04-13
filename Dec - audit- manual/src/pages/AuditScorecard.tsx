import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { FileDown, Share2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ScoreIndicator } from '@/components/ScoreIndicator';
import { WorkstreamRow } from '@/components/WorkstreamRow';
import { SeverityBadge } from '@/components/SeverityBadge';
import { api, type ScorecardResponse } from '@/lib/api';
import type { WorkstreamData } from '@/lib/mock-data';

type FindingItem = { title?: string; description?: string; affectedItems?: string[] } | string;
type RecItem = { title?: string; description?: string } | string;

function extractText(item: FindingItem | RecItem): string {
  if (typeof item === 'string') return item;
  if (!item) return '';
  const parts: string[] = [];
  if ('title' in item && item.title) parts.push(item.title);
  if ('description' in item && item.description) parts.push(item.description);
  if ('affectedItems' in item && Array.isArray(item.affectedItems)) {
    parts.push(item.affectedItems.join(' · '));
  }
  return parts.join(': ');
}

function adaptWorkstream(ws: ScorecardResponse['workstreams'][number], index: number): WorkstreamData {
  const findings = Array.isArray(ws.findings) ? (ws.findings as FindingItem[]) : [];
  const recommendations = Array.isArray(ws.recommendations) ? (ws.recommendations as RecItem[]) : [];

  const metricsObj = ws.metrics as Record<string, unknown> | null;
  const currentStateFromMetrics = metricsObj?.currentState as string | undefined;
  const targetStateFromMetrics = metricsObj?.targetState as string | undefined;

  return {
    id: index + 1,
    domain: ws.workstream_name,
    criterion: ws.workstream_name,
    score: ws.score ?? 0,
    maxScore: ws.max_score,
    currentState: currentStateFromMetrics ?? (findings.length > 0 ? extractText(findings[0]) : '—'),
    targetState: targetStateFromMetrics ?? (recommendations.length > 0 ? extractText(recommendations[0]) : '—'),
    finding: ws.summary ?? (findings.length > 0 ? extractText(findings[0]) : '—'),
    findingDetail: findings.map(extractText).join('\n\n') || ws.summary || '—',
    evidence: findings.map(extractText).join('\n') || '—',
    recommendation: recommendations.map(extractText).join('\n') || '—',
  };
}

export default function AuditScorecard() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();

  const [data, setData] = useState<ScorecardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    api
      .getScorecard(id)
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : 'Error al cargar'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="p-6 max-w-7xl">
        <p className="text-muted-foreground text-sm">Cargando scorecard...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-6 max-w-7xl space-y-4">
        <p className="text-destructive text-sm">{error || 'No se encontró la auditoría'}</p>
        <Button variant="outline" onClick={() => navigate('/dashboard')}>
          Volver al dashboard
        </Button>
      </div>
    );
  }

  const { audit, workstreams } = data;
  const overallScore = audit.total_score != null ? Number(audit.total_score) : null;
  const clientLabel = `${audit.client_name} · ${audit.platform.replace('_', ' ')}`;
  const adaptedWorkstreams = workstreams.map(adaptWorkstream);

  // Critical findings = workstreams with severity 'critical'
  const criticalWorkstreams = workstreams.filter((w) => w.severity === 'critical');

  return (
    <div className="p-6 max-w-7xl space-y-6">
      {/* Breadcrumb */}
      <nav className="text-sm text-muted-foreground flex items-center gap-1.5">
        <button className="hover:text-foreground" onClick={() => navigate('/dashboard')}>
          Dashboard
        </button>
        <span>/</span>
        <span>Auditorías</span>
        <span>/</span>
        <span className="text-foreground">{clientLabel}</span>
      </nav>

      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold">DEC Audit · {audit.layer} Layer</h1>
          <p className="text-muted-foreground">
            {audit.platform.replace(/_/g, ' ')} · {audit.client_name}
            {audit.started_at && (
              <> · {new Date(audit.started_at).toLocaleDateString('es-PE', { day: 'numeric', month: 'long', year: 'numeric' })}</>
            )}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {overallScore != null ? (
            <ScoreIndicator score={overallScore} maxScore={5.0} size="lg" />
          ) : (
            <span className="text-muted-foreground text-sm">Sin score aún</span>
          )}
          <div className="flex flex-col gap-1.5">
            <Button variant="outline" size="sm" className="gap-1.5">
              <FileDown className="w-3.5 h-3.5" /> Exportar PDF
            </Button>
            <Button variant="outline" size="sm" className="gap-1.5">
              <Share2 className="w-3.5 h-3.5" /> Compartir
            </Button>
          </div>
        </div>
      </div>

      {/* Summary stats when no workstreams yet */}
      {workstreams.length === 0 && (
        <div className="border rounded-xl p-6 text-center text-muted-foreground">
          <p className="text-sm">
            {audit.status === 'pending'
              ? 'La auditoría aún no ha sido ejecutada.'
              : audit.status === 'running' || audit.status === 'parsing'
                ? 'La auditoría está en progreso...'
                : 'No hay resultados disponibles.'}
          </p>
          {(audit.status === 'running' || audit.status === 'parsing') && (
            <Button className="mt-4" onClick={() => navigate(`/audit/${id}/running`)}>
              Ver progreso
            </Button>
          )}
        </div>
      )}

      {/* Scorecard table */}
      {adaptedWorkstreams.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold mb-3">DEC Scorecard</h2>
          <div className="border rounded-lg overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-secondary">
                <tr>
                  <th className="text-left p-3 font-medium w-10">#</th>
                  <th className="text-left p-3 font-medium">Dominio</th>
                  <th className="text-left p-3 font-medium">Criterio</th>
                  <th className="text-left p-3 font-medium">Score</th>
                  <th className="text-left p-3 font-medium">Estado Actual (From)</th>
                  <th className="text-left p-3 font-medium">Estado Objetivo (To)</th>
                  <th className="text-left p-3 font-medium">Hallazgo</th>
                  <th className="w-8"></th>
                </tr>
              </thead>
              <tbody>
                {adaptedWorkstreams.map((ws) => (
                  <WorkstreamRow key={ws.id} data={ws} />
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Critical findings */}
      {criticalWorkstreams.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold mb-3">Hallazgos Críticos</h2>
          <div className="space-y-3">
            {criticalWorkstreams.map((ws, i) => (
              <div key={i} className="border rounded-lg p-4 flex items-start gap-4">
                <SeverityBadge severity="critical" />
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm">{ws.summary ?? ws.workstream_name}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{ws.workstream_name}</p>
                </div>
                {ws.score != null && (
                  <div className="text-sm font-medium text-destructive shrink-0">
                    {ws.score} / {ws.max_score}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
