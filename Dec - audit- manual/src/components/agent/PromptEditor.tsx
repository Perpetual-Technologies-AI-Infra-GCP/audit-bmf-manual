import { useState, useEffect } from 'react';
import { ChevronRight, RotateCcw, Save, History, Loader2, CheckCircle2, Database, FileText, Sparkles, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { GlobalPromptEditor } from './GlobalPromptEditor';
import {
  agentApi,
  WORKSTREAMS,
  type Platform,
  type Layer,
  type PromptTemplate,
  type PromptHistoryEntry,
} from '@/lib/agent-api';

// ─── Types ────────────────────────────────────────────────────────────────────

interface Props {
  platform: Platform;
  layer: Layer;
  isActive: boolean;
}

// ─── Source badge ─────────────────────────────────────────────────────────────

function sourceLabel(source: PromptTemplate['source']) {
  if (source === 'db') return { label: 'Personalizado', icon: Database, cls: 'bg-primary/10 text-primary border-primary/20' };
  if (source === 'file') return { label: 'Archivo .md', icon: FileText, cls: 'bg-secondary text-muted-foreground' };
  return { label: 'Default', icon: Sparkles, cls: 'bg-secondary text-muted-foreground' };
}

// ─── History panel ────────────────────────────────────────────────────────────

function HistoryPanel({
  workstreamId, platform, layer, onClose,
}: {
  workstreamId: string;
  platform: Platform;
  layer: Layer;
  onClose: () => void;
}) {
  const [items, setItems] = useState<PromptHistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    agentApi.getPromptHistory(workstreamId, platform, layer).then(setItems).finally(() => setLoading(false));
  }, [workstreamId, platform, layer]);

  return (
    <div className="border rounded-lg p-4 space-y-3 bg-muted/20">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-medium">Historial de versiones</h4>
        <button onClick={onClose} className="text-xs text-muted-foreground hover:text-foreground">Cerrar</button>
      </div>
      {loading ? (
        <p className="text-xs text-muted-foreground">Cargando...</p>
      ) : items.length === 0 ? (
        <p className="text-xs text-muted-foreground">Sin historial aún.</p>
      ) : (
        <div className="space-y-2">
          {items.map((item) => (
            <div key={item.id} className="border rounded p-3 bg-background">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-mono text-muted-foreground">v{item.version}</span>
                <span className="text-xs text-muted-foreground">
                  {new Date(item.changed_at).toLocaleDateString('es-PE', { day: 'numeric', month: 'short', year: 'numeric' })}
                </span>
              </div>
              {item.change_notes && (
                <p className="text-xs text-foreground font-medium mb-1">"{item.change_notes}"</p>
              )}
              <p className="text-xs font-mono text-muted-foreground line-clamp-2">{item.preview}…</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Single editable row ──────────────────────────────────────────────────────

function PromptEditorRow({
  template, platform, layer, onSaved,
}: {
  template: PromptTemplate;
  platform: Platform;
  layer: Layer;
  onSaved: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(template.systemPrompt);
  const [changeNotes, setChangeNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [saved, setSaved] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  const isDirty = value !== template.systemPrompt;
  const canSave = isDirty && changeNotes.trim().length > 0;
  const src = sourceLabel(template.source);
  const SrcIcon = src.icon;

  async function handleSave() {
    setSaving(true);
    try {
      await agentApi.savePrompt(template.workstreamId, value, changeNotes.trim(), platform, layer);
      setChangeNotes('');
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
      await agentApi.restorePrompt(template.workstreamId, platform, layer);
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
          {template.workstreamId.replace('ws', '')}
        </span>
        <span className="flex-1 text-sm font-medium truncate">{template.workstreamName}</span>
        <Badge variant="outline" className={`text-xs shrink-0 flex items-center gap-1 ${src.cls}`}>
          <SrcIcon className="w-3 h-3" />
          {src.label}
          {template.isCustom && ` v${template.version}`}
        </Badge>
        {open
          ? <ChevronRight className="w-4 h-4 rotate-90 text-muted-foreground" />
          : <ChevronRight className="w-4 h-4 text-muted-foreground" />}
      </button>

      {open && (
        <div className="border-t space-y-3 p-4 bg-muted/10">
          <Textarea
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className="font-mono text-xs min-h-[240px] resize-y"
          />

          <div className="space-y-1.5">
            <label className="text-xs text-muted-foreground font-medium">
              Nota del cambio <span className="text-destructive">*</span>
            </label>
            <input
              type="text"
              value={changeNotes}
              onChange={(e) => setChangeNotes(e.target.value)}
              placeholder="Ej: Ajusté el criterio de scoring para broad match..."
              className="w-full border rounded-md px-3 py-1.5 text-xs bg-background placeholder:text-muted-foreground/60 focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex gap-2">
              <Button size="sm" onClick={handleSave} disabled={saving || !canSave} className="gap-1.5">
                {saving
                  ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  : saved
                  ? <CheckCircle2 className="w-3.5 h-3.5" />
                  : <Save className="w-3.5 h-3.5" />}
                {saved ? 'Guardado' : 'Guardar'}
              </Button>
              <Button
                size="sm" variant="outline"
                onClick={() => { setValue(template.systemPrompt); setChangeNotes(''); }}
                disabled={!isDirty}
              >
                Descartar
              </Button>
            </div>
            <div className="flex gap-2">
              <Button
                size="sm" variant="ghost"
                className="gap-1.5 text-muted-foreground"
                onClick={() => setShowHistory((v) => !v)}
              >
                <History className="w-3.5 h-3.5" /> Historial
              </Button>
              {template.isCustom && (
                <Button
                  size="sm" variant="ghost"
                  className="gap-1.5 text-muted-foreground"
                  onClick={handleRestore}
                  disabled={restoring}
                >
                  {restoring ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RotateCcw className="w-3.5 h-3.5" />}
                  Restaurar original
                </Button>
              )}
            </div>
          </div>

          {showHistory && (
            <HistoryPanel
              workstreamId={template.workstreamId}
              platform={platform}
              layer={layer}
              onClose={() => setShowHistory(false)}
            />
          )}
        </div>
      )}
    </div>
  );
}

// ─── Placeholder row (non-active combination) ─────────────────────────────────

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

export function PromptEditor({ platform, layer, isActive }: Props) {
  const [templates, setTemplates] = useState<PromptTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  function load() {
    if (!isActive) { setLoading(false); return; }
    setLoading(true);
    agentApi
      .getPrompts(platform, layer)
      .then(setTemplates)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    setTemplates([]);
    setError('');
    load();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [platform, layer, isActive]);

  if (!isActive) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-muted-foreground">
          Los prompts de estos 14 workstreams aún no están configurados para esta combinación.
        </p>
        <div className="space-y-2">
          {WORKSTREAMS.map((ws) => (
            <PlaceholderRow key={ws.id} id={ws.id} name={ws.name} />
          ))}
        </div>
      </div>
    );
  }

  if (loading) return <p className="text-sm text-muted-foreground">Cargando prompts...</p>;
  if (error) return <p className="text-sm text-destructive">{error}</p>;

  const customCount = templates.filter((t) => t.isCustom).length;

  return (
    <div className="space-y-4">
      {/* ── Prompt Central Google Ads ── */}
      <GlobalPromptEditor platform={platform} layer={layer} />

      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {customCount > 0
            ? <>{customCount} prompt{customCount > 1 ? 's' : ''} personalizados</>
            : 'Todos los prompts usan la configuración por defecto'}
        </p>
        <div className="flex gap-2 text-xs text-muted-foreground">
          <span className="flex items-center gap-1"><Database className="w-3 h-3" /> DB</span>
          <span className="flex items-center gap-1"><FileText className="w-3 h-3" /> Archivo</span>
          <span className="flex items-center gap-1"><Sparkles className="w-3 h-3" /> Default</span>
        </div>
      </div>
      <ScrollArea className="h-[calc(100vh-380px)]">
        <div className="space-y-2 pr-1">
          {templates.map((t) => (
            <PromptEditorRow
              key={t.workstreamId}
              template={t}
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
