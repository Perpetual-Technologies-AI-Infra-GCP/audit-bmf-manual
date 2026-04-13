import { useState, useEffect } from 'react';
import { Bot, ScrollText, FileCode2, Settings2 } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AgentLogViewer } from '@/components/agent/AgentLogViewer';
import { PromptEditor } from '@/components/agent/PromptEditor';
import { AnalyzerConfigEditor } from '@/components/agent/AnalyzerConfigEditor';
import { api, type AuditRow } from '@/lib/api';
import {
  LAYER_LABELS,
  PLATFORM_LABELS,
  getPlatforms,
  isConfigured,
  type Layer,
  type Platform,
} from '@/lib/agent-api';

// ─── Selectors ───────────────────────────────────────────────────────────────

function LayerSelector({
  value,
  onChange,
}: {
  value: Layer;
  onChange: (v: Layer) => void;
}) {
  const layers: Layer[] = ['back', 'middle', 'front'];
  return (
    <div className="flex items-center gap-2">
      <span className="text-xs font-medium text-muted-foreground shrink-0">Capa</span>
      <div className="flex rounded-lg border overflow-hidden">
        {layers.map((l, i) => (
          <button
            key={l}
            onClick={() => onChange(l)}
            className={[
              'px-3 py-1.5 text-xs font-medium transition-colors',
              i > 0 ? 'border-l' : '',
              value === l
                ? 'bg-primary text-primary-foreground'
                : 'bg-background text-muted-foreground hover:bg-muted',
            ].join(' ')}
          >
            {LAYER_LABELS[l]}
          </button>
        ))}
      </div>
    </div>
  );
}

function PlatformSelector({
  layer,
  value,
  onChange,
}: {
  layer: Layer;
  value: Platform;
  onChange: (v: Platform) => void;
}) {
  const platforms = getPlatforms(layer);
  return (
    <div className="flex items-center gap-2">
      <span className="text-xs font-medium text-muted-foreground shrink-0">Plataforma</span>
      <div className={`flex rounded-lg border overflow-hidden ${layer === 'back' ? 'opacity-60' : ''}`}>
        {platforms.map((p, i) => (
          <button
            key={p}
            onClick={() => onChange(p)}
            disabled={layer === 'back'}
            className={[
              'px-3 py-1.5 text-xs font-medium transition-colors',
              i > 0 ? 'border-l' : '',
              value === p
                ? 'bg-primary text-primary-foreground'
                : 'bg-background text-muted-foreground hover:bg-muted',
              layer === 'back' ? 'cursor-default' : '',
            ].join(' ')}
          >
            {PLATFORM_LABELS[p]}
          </button>
        ))}
      </div>
    </div>
  );
}

// ─── Status chip ──────────────────────────────────────────────────────────────

function ActiveChip({ active }: { active: boolean }) {
  if (active) {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-green-700 bg-green-50 border border-green-200 rounded-full px-2 py-0.5">
        <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
        14 workstreams configurados
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs text-muted-foreground bg-muted border rounded-full px-2 py-0.5">
      <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground/50" />
      Por configurar
    </span>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function AgentControlPanel() {
  const [layer, setLayer] = useState<Layer>('middle');
  const [platform, setPlatform] = useState<Platform>('google_ads');
  const [audits, setAudits] = useState<AuditRow[]>([]);
  const [selectedAuditId, setSelectedAuditId] = useState<string>('');
  const [loadingAudits, setLoadingAudits] = useState(true);

  // When layer changes, reset platform to the first available for that layer
  function handleLayerChange(l: Layer) {
    setLayer(l);
    const available = getPlatforms(l);
    if (!available.includes(platform)) {
      setPlatform(available[0]);
    }
  }

  const active = isConfigured(layer, platform);

  useEffect(() => {
    api
      .listAudits()
      .then((rows) => {
        const completed = rows.filter((r) => r.status === 'completed');
        setAudits(completed);
        if (completed.length > 0) setSelectedAuditId(completed[0].id);
      })
      .finally(() => setLoadingAudits(false));
  }, []);

  return (
    <div className="p-6 max-w-7xl space-y-5">
      {/* Header */}
      <div className="flex items-start gap-3">
        <Bot className="w-8 h-8 text-primary mt-0.5 shrink-0" />
        <div>
          <h1 className="text-2xl font-bold">Agent Control Panel</h1>
          <p className="text-muted-foreground text-sm mt-0.5">
            Monitorea los logs del agente, edita los prompts por workstream y configura los parámetros de cada analizador.
          </p>
        </div>
      </div>

      {/* ── Selectors ── */}
      <div className="flex flex-wrap items-center gap-3 p-4 border rounded-xl bg-muted/20">
        <LayerSelector value={layer} onChange={handleLayerChange} />
        <div className="w-px h-6 bg-border" />
        <PlatformSelector layer={layer} value={platform} onChange={setPlatform} />
        <div className="ml-auto">
          <ActiveChip active={active} />
        </div>
      </div>

      {/* ── Tabs ── */}
      <Tabs defaultValue="logs">
        <TabsList className="grid w-full grid-cols-3 max-w-lg">
          <TabsTrigger value="logs" className="gap-1.5">
            <ScrollText className="w-4 h-4" /> Logs
          </TabsTrigger>
          <TabsTrigger value="prompts" className="gap-1.5">
            <FileCode2 className="w-4 h-4" /> Prompts
          </TabsTrigger>
          <TabsTrigger value="configs" className="gap-1.5">
            <Settings2 className="w-4 h-4" /> Analizadores
          </TabsTrigger>
        </TabsList>

        {/* ── LOGS TAB ── */}
        <TabsContent value="logs" className="mt-6">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <label className="text-sm font-medium shrink-0">Auditoría:</label>
              {loadingAudits ? (
                <span className="text-sm text-muted-foreground">Cargando...</span>
              ) : audits.length === 0 ? (
                <span className="text-sm text-muted-foreground">Sin auditorías completadas aún.</span>
              ) : (
                <select
                  value={selectedAuditId}
                  onChange={(e) => setSelectedAuditId(e.target.value)}
                  className="border rounded-md px-3 py-1.5 text-sm bg-background max-w-sm"
                >
                  {audits.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.client_name} · {a.platform.replace(/_/g, ' ')} ·{' '}
                      {new Date(a.created_at).toLocaleDateString('es-PE', { day: 'numeric', month: 'short' })}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {selectedAuditId ? (
              <AgentLogViewer auditId={selectedAuditId} />
            ) : (
              <p className="text-sm text-muted-foreground">Selecciona una auditoría para ver los logs.</p>
            )}
          </div>
        </TabsContent>

        {/* ── PROMPTS TAB ── */}
        <TabsContent value="prompts" className="mt-6">
          <PromptEditor platform={platform} layer={layer} isActive={active} />
        </TabsContent>

        {/* ── CONFIGS TAB ── */}
        <TabsContent value="configs" className="mt-6">
          <AnalyzerConfigEditor platform={platform} layer={layer} isActive={active} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
