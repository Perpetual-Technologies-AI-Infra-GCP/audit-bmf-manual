import { useState, useEffect } from 'react';
import { Globe, Save, RotateCcw, Loader2, CheckCircle2, Database, FileText, Minus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { agentApi, type Platform, type Layer, type GlobalPrompt } from '@/lib/agent-api';

interface Props {
  platform: Platform;
  layer: Layer;
}

function sourceLabel(source: GlobalPrompt['source']) {
  if (source === 'db')    return { label: 'Personalizado', icon: Database, cls: 'bg-primary/10 text-primary border-primary/20' };
  if (source === 'file')  return { label: 'Archivo .md',  icon: FileText,  cls: 'bg-secondary text-muted-foreground' };
  return                         { label: 'Vacío',         icon: Minus,     cls: 'bg-secondary text-muted-foreground' };
}

export function GlobalPromptEditor({ platform, layer }: Props) {
  const [data, setData]         = useState<GlobalPrompt | null>(null);
  const [value, setValue]       = useState('');
  const [loading, setLoading]   = useState(true);
  const [saving, setSaving]     = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [saved, setSaved]       = useState(false);
  const [open, setOpen]         = useState(false);
  const [error, setError]       = useState('');

  function load() {
    setLoading(true);
    agentApi
      .getGlobalPrompt(platform, layer)
      .then((d) => {
        setData(d);
        setValue(d.systemPrompt);
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    load();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [platform, layer]);

  async function handleSave() {
    setSaving(true);
    try {
      await agentApi.saveGlobalPrompt(value, platform, layer);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
      load();
    } finally {
      setSaving(false);
    }
  }

  async function handleRestore() {
    setRestoring(true);
    try {
      await agentApi.restoreGlobalPrompt(platform, layer);
      load();
    } finally {
      setRestoring(false);
    }
  }

  const isDirty = data !== null && value !== data.systemPrompt;
  const src = data ? sourceLabel(data.source) : sourceLabel('empty');
  const SrcIcon = src.icon;

  return (
    <div className="border rounded-xl overflow-hidden bg-muted/5">
      {/* Header */}
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-muted/40 transition-colors"
      >
        <Globe className="w-4 h-4 text-primary shrink-0" />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold leading-tight">Prompt Central — Google Ads</p>
          <p className="text-xs text-muted-foreground mt-0.5">
            Se antepone automáticamente al prompt de cada workstream
          </p>
        </div>
        {!loading && data && (
          <Badge variant="outline" className={`text-xs shrink-0 flex items-center gap-1 ${src.cls}`}>
            <SrcIcon className="w-3 h-3" />
            {src.label}
            {data.isCustom && ` v${data.version}`}
          </Badge>
        )}
        <span className="text-xs text-muted-foreground shrink-0 ml-1">
          {open ? '▲' : '▼'}
        </span>
      </button>

      {/* Body */}
      {open && (
        <div className="border-t p-4 space-y-3 bg-muted/10">
          {loading ? (
            <p className="text-sm text-muted-foreground">Cargando...</p>
          ) : error ? (
            <p className="text-sm text-destructive">{error}</p>
          ) : (
            <>
              <p className="text-xs text-muted-foreground">
                Escribe aquí instrucciones generales que apliquen a <strong>todos</strong> los workstreams
                de Google Ads (voz, restricciones de tono, contexto de industria, etc.).
                Si está vacío, se ignora y cada workstream usa solo su propio prompt.
              </p>
              <Textarea
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder="Ej: Siempre responde considerando que el cliente opera en retail de moda en Perú. El CMO revisa estos reportes directamente..."
                className="font-mono text-xs min-h-[180px] resize-y"
              />

              <div className="flex items-center justify-between gap-2">
                <div className="flex gap-2">
                  <Button size="sm" onClick={handleSave} disabled={saving || !isDirty} className="gap-1.5">
                    {saving
                      ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      : saved
                      ? <CheckCircle2 className="w-3.5 h-3.5" />
                      : <Save className="w-3.5 h-3.5" />}
                    {saved ? 'Guardado' : 'Guardar'}
                  </Button>
                  <Button
                    size="sm" variant="outline"
                    onClick={() => setValue(data?.systemPrompt ?? '')}
                    disabled={!isDirty}
                  >
                    Descartar
                  </Button>
                </div>
                {data?.isCustom && (
                  <Button
                    size="sm" variant="ghost"
                    className="gap-1.5 text-muted-foreground"
                    onClick={handleRestore}
                    disabled={restoring}
                  >
                    {restoring
                      ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      : <RotateCcw className="w-3.5 h-3.5" />}
                    Restaurar original
                  </Button>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
