import { useState, useEffect } from 'react';
import { ChevronRight, Save, RotateCcw, Loader2, CheckCircle2, Settings2, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  agentApi,
  WORKSTREAMS,
  type Platform,
  type Layer,
  type AnalyzerConfig,
} from '@/lib/agent-api';

// ─── Types ────────────────────────────────────────────────────────────────────

interface Props {
  platform: Platform;
  layer: Layer;
  isActive: boolean;
}

// ─── Editable config row ──────────────────────────────────────────────────────

function ConfigRow({
  cfg, platform, layer, onSaved,
}: {
  cfg: AnalyzerConfig;
  platform: Platform;
  layer: Layer;
  onSaved: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(JSON.stringify(cfg.config, null, 2));
  const [jsonError, setJsonError] = useState('');
  const [saving, setSaving] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [saved, setSaved] = useState(false);

  const originalValue = JSON.stringify(cfg.config, null, 2);
  const isDirty = value !== originalValue;

  function handleChange(v: string) {
    setValue(v);
    try {
      JSON.parse(v);
      setJsonError('');
    } catch {
      setJsonError('JSON inválido');
    }
  }

  async function handleSave() {
    if (jsonError) return;
    setSaving(true);
    try {
      await agentApi.saveConfig(cfg.workstreamId, JSON.parse(value), platform, layer);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
      onSaved();
    } finally {
      setSaving(false);
    }
  }

  async function handleRestore() {
    setRestoring(true);
    try {
      await agentApi.restoreConfig(cfg.workstreamId, platform, layer);
      onSaved();
    } finally {
      setRestoring(false);
    }
  }

  return (
    <div className="border rounded-lg overflow-hidden">
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-muted/40 transition-colors"
      >
        <span className="text-muted-foreground w-5 text-xs font-mono shrink-0">
          {cfg.workstreamId.replace('ws', '')}
        </span>
        <span className="flex-1 text-sm font-medium truncate">{cfg.workstreamName}</span>
        {cfg.isCustom ? (
          <Badge variant="outline" className="text-xs shrink-0 bg-primary/10 text-primary border-primary/20 flex items-center gap-1">
            <Settings2 className="w-3 h-3" /> Configurado
          </Badge>
        ) : (
          <Badge variant="outline" className="text-xs shrink-0 text-muted-foreground">
            Por defecto
          </Badge>
        )}
        {open
          ? <ChevronRight className="w-4 h-4 rotate-90 text-muted-foreground" />
          : <ChevronRight className="w-4 h-4 text-muted-foreground" />}
      </button>

      {open && (
        <div className="border-t space-y-3 p-4 bg-muted/10">
          <p className="text-xs text-muted-foreground">
            Define los umbrales y parámetros de este analizador en formato JSON.
          </p>
          <Textarea
            value={value}
            onChange={(e) => handleChange(e.target.value)}
            className={`font-mono text-xs min-h-[160px] resize-y ${jsonError ? 'border-destructive' : ''}`}
          />
          {jsonError && <p className="text-xs text-destructive">{jsonError}</p>}

          <div className="flex items-center gap-2">
            <Button
              size="sm" onClick={handleSave}
              disabled={saving || !isDirty || !!jsonError}
              className="gap-1.5"
            >
              {saving
                ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                : saved
                ? <CheckCircle2 className="w-3.5 h-3.5" />
                : <Save className="w-3.5 h-3.5" />}
              {saved ? 'Guardado' : 'Guardar'}
            </Button>
            <Button
              size="sm" variant="outline"
              onClick={() => { setValue(originalValue); setJsonError(''); }}
              disabled={!isDirty}
            >
              Descartar
            </Button>
            {cfg.isCustom && (
              <Button
                size="sm" variant="ghost"
                className="gap-1.5 text-muted-foreground ml-auto"
                onClick={handleRestore}
                disabled={restoring}
              >
                {restoring ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RotateCcw className="w-3.5 h-3.5" />}
                Restaurar
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Placeholder row ──────────────────────────────────────────────────────────

function PlaceholderRow({ id, name }: { id: string; name: string }) {
  return (
    <div className="border rounded-lg px-4 py-3 flex items-center gap-3 opacity-50 cursor-not-allowed select-none">
      <span className="text-muted-foreground w-5 text-xs font-mono shrink-0">
        {id.replace('ws', '')}
      </span>
      <Lock className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
      <span className="flex-1 text-sm text-muted-foreground truncate">{name}</span>
      <Badge variant="outline" className="text-xs text-muted-foreground shrink-0">
        Por configurar
      </Badge>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export function AnalyzerConfigEditor({ platform, layer, isActive }: Props) {
  const [configs, setConfigs] = useState<AnalyzerConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  function load() {
    if (!isActive) { setLoading(false); return; }
    setLoading(true);
    agentApi
      .getConfigs(platform, layer)
      .then(setConfigs)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    setConfigs([]);
    setError('');
    load();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [platform, layer, isActive]);

  if (!isActive) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-muted-foreground">
          Los analizadores de esta combinación aún no están configurados.
        </p>
        <div className="space-y-2">
          {WORKSTREAMS.map((ws) => (
            <PlaceholderRow key={ws.id} id={ws.id} name={ws.name} />
          ))}
        </div>
      </div>
    );
  }

  if (loading) return <p className="text-sm text-muted-foreground">Cargando configs...</p>;
  if (error) return <p className="text-sm text-destructive">{error}</p>;

  const customCount = configs.filter((c) => c.isCustom).length;

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        {customCount > 0
          ? <>{customCount} analizador{customCount > 1 ? 'es' : ''} con configuración personalizada</>
          : 'Todos los analizadores usan los parámetros por defecto'}
      </p>
      <ScrollArea className="h-[calc(100vh-340px)]">
        <div className="space-y-2 pr-1">
          {configs.map((c) => (
            <ConfigRow
              key={c.workstreamId}
              cfg={c}
              platform={platform}
              layer={layer}
              onSaved={load}
            />
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}
