import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, FileSearch, Calendar, BarChart2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PlatformIcon } from '@/components/PlatformIcon';
import { ScoreIndicator } from '@/components/ScoreIndicator';
import { StatusBadge } from '@/components/StatusBadge';
import { api, type AuditRow } from '@/lib/api';

const platformLabels: Record<string, string> = {
  google_ads: 'Google Ads',
  meta_ads: 'Meta Ads',
  tiktok_ads: 'TikTok Ads',
  dv360: 'DV360',
};

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('es-PE', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function timeSince(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const days = Math.floor(diff / 86400000);
  if (days === 0) return 'hoy';
  if (days === 1) return 'hace 1 día';
  return `hace ${days} días`;
}

export default function Dashboard() {
  const navigate = useNavigate();
  const [audits, setAudits] = useState<AuditRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .listAudits()
      .then((data) => setAudits(data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  // Derive unique clients from audits
  const clients = Array.from(
    audits
      .reduce((map, audit) => {
        const key = audit.client_name;
        if (!map.has(key)) {
          map.set(key, {
            name: audit.client_name,
            industry: audit.industry,
            lastAudit: audit.created_at,
            auditsCount: 0,
            lastScore: audit.total_score ?? null,
            lastPlatform: audit.platform,
          });
        }
        const c = map.get(key)!;
        c.auditsCount += 1;
        return map;
      }, new Map<string, { name: string; industry: string; lastAudit: string; auditsCount: number; lastScore: number | null; lastPlatform: string }>())
      .values(),
  );

  const completedAudits = audits.filter((a) => a.status === 'completed');
  const lastAuditDate = audits.length > 0 ? timeSince(audits[0].created_at) : '—';

  return (
    <div className="p-6 space-y-6 max-w-7xl">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Plataforma de auditoría manual DEC · Google Ads Middle Layer
          </p>
        </div>
        <Button className="gap-2" onClick={() => navigate('/audit/new')}>
          <Plus className="w-4 h-4" />
          Nueva auditoría manual
        </Button>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-card border rounded-xl p-5">
          <div className="flex items-center gap-2 text-muted-foreground mb-2">
            <FileSearch className="w-4 h-4" />
            <p className="text-sm">Clientes auditados</p>
          </div>
          <p className="text-3xl font-bold">{loading ? '—' : clients.length}</p>
        </div>
        <div className="bg-card border rounded-xl p-5">
          <div className="flex items-center gap-2 text-muted-foreground mb-2">
            <BarChart2 className="w-4 h-4" />
            <p className="text-sm">Auditorías completadas</p>
          </div>
          <p className="text-3xl font-bold">{loading ? '—' : completedAudits.length}</p>
        </div>
        <div className="bg-card border rounded-xl p-5">
          <div className="flex items-center gap-2 text-muted-foreground mb-2">
            <Calendar className="w-4 h-4" />
            <p className="text-sm">Última auditoría</p>
          </div>
          <p className="text-3xl font-bold">{loading ? '—' : lastAuditDate}</p>
        </div>
      </div>

      {/* Clients table */}
      {clients.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold mb-3">Clientes</h2>
          <div className="border rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-secondary">
                <tr>
                  <th className="text-left p-3 font-medium">Cliente</th>
                  <th className="text-left p-3 font-medium">Industria</th>
                  <th className="text-left p-3 font-medium">Auditorías</th>
                  <th className="text-left p-3 font-medium">Último score</th>
                  <th className="text-left p-3 font-medium">Última auditoría</th>
                  <th className="p-3"></th>
                </tr>
              </thead>
              <tbody>
                {clients.map((client) => (
                  <tr key={client.name} className="border-t hover:bg-secondary/40 transition-colors">
                    <td className="p-3 font-medium">{client.name}</td>
                    <td className="p-3 text-muted-foreground">{client.industry}</td>
                    <td className="p-3">
                      <span className="bg-secondary text-muted-foreground rounded px-2 py-0.5 text-xs font-mono">
                        {client.auditsCount}
                      </span>
                    </td>
                    <td className="p-3">
                      {client.lastScore != null ? (
                        <ScoreIndicator score={client.lastScore} maxScore={5} size="sm" />
                      ) : (
                        <span className="text-muted-foreground text-xs">—</span>
                      )}
                    </td>
                    <td className="p-3 text-muted-foreground">{formatDate(client.lastAudit)}</td>
                    <td className="p-3">
                      <Button size="sm" variant="outline" onClick={() => navigate('/audit/new')}>
                        Auditar
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Recent audits */}
      <div>
        <h2 className="text-lg font-semibold mb-3">Auditorías recientes</h2>
        {loading ? (
          <p className="text-sm text-muted-foreground">Cargando...</p>
        ) : audits.length === 0 ? (
          <div className="border rounded-xl p-8 text-center text-muted-foreground">
            <p className="text-sm">Aún no hay auditorías. Crea la primera.</p>
            <Button className="mt-4 gap-2" onClick={() => navigate('/audit/new')}>
              <Plus className="w-4 h-4" />
              Nueva auditoría
            </Button>
          </div>
        ) : (
          <div className="border rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-secondary">
                <tr>
                  <th className="text-left p-3 font-medium">Fecha</th>
                  <th className="text-left p-3 font-medium">Plataforma</th>
                  <th className="text-left p-3 font-medium">Cliente</th>
                  <th className="text-left p-3 font-medium">Capa</th>
                  <th className="text-left p-3 font-medium">Score</th>
                  <th className="text-left p-3 font-medium">Estado</th>
                </tr>
              </thead>
              <tbody>
                {audits.map((a) => (
                  <tr
                    key={a.id}
                    className="border-t cursor-pointer hover:bg-secondary/50 transition-colors"
                    onClick={() =>
                      a.status === 'completed'
                        ? navigate(`/audit/${a.id}/scorecard`)
                        : a.status === 'running' || a.status === 'parsing'
                          ? navigate(`/audit/${a.id}/running`)
                          : undefined
                    }
                  >
                    <td className="p-3 text-muted-foreground">{formatDate(a.created_at)}</td>
                    <td className="p-3">
                      <div className="flex items-center gap-2">
                        <PlatformIcon platform={a.platform as 'google_ads' | 'meta_ads' | 'tiktok_ads'} size={16} />
                        {platformLabels[a.platform] ?? a.platform}
                      </div>
                    </td>
                    <td className="p-3">{a.client_name}</td>
                    <td className="p-3 capitalize">{a.layer}</td>
                    <td className="p-3">
                      {a.total_score != null ? (
                        <ScoreIndicator score={Number(a.total_score)} maxScore={5} size="sm" />
                      ) : (
                        <span className="text-muted-foreground text-xs">—</span>
                      )}
                    </td>
                    <td className="p-3">
                      <StatusBadge
                        status={a.status === 'completed' ? 'completed' : a.status === 'failed' ? 'error' : 'running'}
                        label={
                          a.status === 'completed' ? '✓ Completada' :
                          a.status === 'failed' ? '✗ Error' :
                          a.status === 'running' ? 'Ejecutando...' :
                          a.status === 'parsing' ? 'Procesando...' :
                          'Pendiente'
                        }
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
