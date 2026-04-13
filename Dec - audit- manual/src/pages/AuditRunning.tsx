import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ProgressStep } from '@/components/ProgressStep';
import { api, type AuditStatus } from '@/lib/api';
import { progressSteps } from '@/lib/mock-data';

export default function AuditRunning() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();

  const [auditStatus, setAuditStatus] = useState<AuditStatus | null>(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [error, setError] = useState('');

  const status = auditStatus?.status;
  const done = status === 'completed';
  const failed = status === 'failed';

  // Workstreams from backend or empty array
  const workstreams = auditStatus?.workstreams ?? [];
  const completedCount = workstreams.filter((w) => w.status === 'completed').length;

  // Rotate progress step messages while running
  useEffect(() => {
    if (done || failed) return;
    const interval = setInterval(() => {
      setStepIndex((prev) => (prev + 1) % progressSteps.length);
    }, 2500);
    return () => clearInterval(interval);
  }, [done, failed]);

  // Poll backend every 2 seconds
  useEffect(() => {
    if (!id) return;
    if (done || failed) return;

    const poll = async () => {
      try {
        const data = await api.getAuditStatus(id);
        setAuditStatus(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Error de conexión');
      }
    };

    poll(); // immediate first fetch
    const interval = setInterval(poll, 2000);
    return () => clearInterval(interval);
  }, [id, done, failed]);

  const progress =
    workstreams.length > 0 ? Math.round((completedCount / workstreams.length) * 100) : 0;

  // For display — use workstreams from backend if available, else show status message
  const hasWorkstreams = workstreams.length > 0;

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-8">
      {/* Header */}
      <div className="text-center space-y-2 pt-8">
        {done ? (
          <div className="w-12 h-12 rounded-full bg-success flex items-center justify-center mx-auto text-success-foreground text-xl">
            ✓
          </div>
        ) : failed ? (
          <div className="w-12 h-12 rounded-full bg-destructive/20 flex items-center justify-center mx-auto text-destructive text-xl">
            ✗
          </div>
        ) : (
          <Loader2 className="w-12 h-12 text-primary animate-spin mx-auto" />
        )}
        <h1 className="text-2xl font-bold">
          {done ? 'Auditoría completada' : failed ? 'Error en la auditoría' : 'Ejecutando auditoría...'}
        </h1>
        {auditStatus && (
          <p className="text-muted-foreground text-sm">
            {done && auditStatus.completed_at
              ? `Completada el ${new Date(auditStatus.completed_at).toLocaleString('es-PE')}`
              : auditStatus.started_at
                ? `Iniciada el ${new Date(auditStatus.started_at).toLocaleString('es-PE')}`
                : null}
          </p>
        )}
      </div>

      {/* Progress bar */}
      {!failed && (
        <div className="space-y-2">
          <div className="h-3 rounded-full overflow-hidden bg-secondary">
            <div
              className="h-full rounded-full transition-all duration-700"
              style={{
                width: done ? '100%' : hasWorkstreams ? `${progress}%` : '5%',
                background: 'linear-gradient(90deg, #1A56DB 0%, #3B82F6 60%, #F97316 100%)',
              }}
            />
          </div>
          <p className="text-sm text-center text-muted-foreground">
            {done
              ? 'Auditoría completada'
              : hasWorkstreams
                ? `${completedCount} / ${workstreams.length} workstreams completados`
                : progressSteps[stepIndex]}
          </p>
        </div>
      )}

      {/* Error message */}
      {failed && auditStatus?.error_message && (
        <div className="bg-destructive/10 border border-destructive/30 rounded-xl p-4 text-sm text-destructive">
          {auditStatus.error_message}
        </div>
      )}

      {/* Network error */}
      {error && (
        <div className="bg-destructive/10 border border-destructive/30 rounded-xl p-4 text-sm text-destructive">
          {error}
        </div>
      )}

      {/* CTA when done */}
      {done && (
        <div className="text-center">
          <Button size="lg" onClick={() => navigate(`/audit/${id}/scorecard`)}>
            Ver scorecard
          </Button>
        </div>
      )}

      {/* Back to dashboard if failed */}
      {failed && (
        <div className="text-center">
          <Button variant="outline" onClick={() => navigate('/dashboard')}>
            Volver al dashboard
          </Button>
        </div>
      )}

      {/* Workstreams grid */}
      {hasWorkstreams && (
        <div>
          <h2 className="text-sm font-semibold text-muted-foreground mb-3">Workstreams</h2>
          <div className="grid grid-cols-2 gap-2">
            {workstreams.map((ws) => (
              <ProgressStep
                key={ws.workstreamId}
                name={ws.workstreamName}
                status={
                  ws.status === 'completed'
                    ? 'completed'
                    : ws.status === 'running'
                      ? 'running'
                      : 'pending'
                }
              />
            ))}
          </div>
        </div>
      )}

      {/* Fallback workstream placeholders while waiting for backend to start */}
      {!hasWorkstreams && !done && !failed && (
        <div>
          <h2 className="text-sm font-semibold text-muted-foreground mb-3">Workstreams</h2>
          <p className="text-xs text-muted-foreground">Iniciando análisis...</p>
        </div>
      )}
    </div>
  );
}
