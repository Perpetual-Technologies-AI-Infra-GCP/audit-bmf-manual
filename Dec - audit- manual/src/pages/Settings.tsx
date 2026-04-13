import { useState, useEffect } from 'react';
import { Settings2, Key, Database, Save, Loader2, CheckCircle2, Eye, EyeOff, AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';

const API_BASE = import.meta.env.VITE_API_URL ?? '';

async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem('auth_token');
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers as Record<string, string> | undefined),
    },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: res.statusText }));
    throw new Error(err.error ?? err.message ?? `API Error: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

// ─── Types ────────────────────────────────────────────────────────────────────

interface SettingsData {
  anthropic: {
    apiKey: string;
    apiKeySet: boolean;
    model: string;
    source: 'settings' | 'env' | 'none';
  };
  db: {
    host: string;
    port: number;
    name: string;
    user: string;
    password: string;
    passwordSet: boolean;
    source: 'settings' | 'env';
  };
}

// ─── Source badge ─────────────────────────────────────────────────────────────

function SourceBadge({ source }: { source: string }) {
  const label = source === 'settings' ? 'Guardado en app' : source === 'env' ? 'Desde .env' : 'No configurado';
  const cls =
    source === 'settings' ? 'bg-green-50 text-green-700 border-green-200' :
    source === 'env'      ? 'bg-blue-50 text-blue-700 border-blue-200'    :
                            'bg-red-50 text-red-700 border-red-200';
  return (
    <span className={`inline-flex items-center text-xs border rounded-full px-2 py-0.5 ${cls}`}>
      {label}
    </span>
  );
}

// ─── Anthropic Section ────────────────────────────────────────────────────────

function AnthropicSection({ data, onSaved }: { data: SettingsData['anthropic']; onSaved: () => void }) {
  const [apiKey, setApiKey]   = useState('');
  const [model, setModel]     = useState(data.model);
  const [show, setShow]       = useState(false);
  const [saving, setSaving]   = useState(false);
  const [saved, setSaved]     = useState(false);
  const [error, setError]     = useState('');

  const MODELS = [
    'claude-opus-4-6',
    'claude-sonnet-4-6',
    'claude-haiku-4-5-20251001',
  ];

  async function handleSave() {
    setSaving(true);
    setError('');
    try {
      await apiFetch('/api/settings/anthropic', {
        method: 'PUT',
        body: JSON.stringify({
          ...(apiKey.trim() ? { apiKey: apiKey.trim() } : {}),
          model,
        }),
      });
      setApiKey('');
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
      onSaved();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  const isDirty = apiKey.trim().length > 0 || model !== data.model;

  return (
    <div className="border rounded-xl p-5 space-y-4">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
          <Key className="w-5 h-5 text-primary" />
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <h2 className="font-semibold text-sm">Anthropic API</h2>
            <SourceBadge source={data.source} />
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            API key y modelo para el agente de auditoría
          </p>
        </div>
      </div>

      <div className="space-y-3">
        {/* API Key */}
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground">API Key</label>
          <div className="relative">
            <input
              type={show ? 'text' : 'password'}
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder={data.apiKeySet ? 'Nueva clave (dejar vacío para mantener la actual)' : 'sk-ant-...'}
              className="w-full border rounded-md px-3 py-2 text-sm pr-10 bg-background placeholder:text-muted-foreground/50 focus:outline-none focus:ring-1 focus:ring-primary font-mono"
            />
            <button
              type="button"
              onClick={() => setShow((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          {data.apiKeySet && (
            <p className="text-xs text-muted-foreground">
              Clave actual: <span className="font-mono">{data.apiKey}</span>
            </p>
          )}
        </div>

        {/* Model */}
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground">Modelo</label>
          <select
            value={model}
            onChange={(e) => setModel(e.target.value)}
            className="w-full border rounded-md px-3 py-2 text-sm bg-background focus:outline-none focus:ring-1 focus:ring-primary"
          >
            {MODELS.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
        </div>
      </div>

      {error && <p className="text-xs text-destructive">{error}</p>}

      <div className="flex items-center gap-2 pt-1">
        <Button size="sm" onClick={handleSave} disabled={saving || !isDirty} className="gap-1.5">
          {saving
            ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
            : saved
            ? <CheckCircle2 className="w-3.5 h-3.5" />
            : <Save className="w-3.5 h-3.5" />}
          {saved ? 'Guardado' : 'Guardar'}
        </Button>
        <p className="text-xs text-muted-foreground">Los cambios aplican en la próxima llamada al agente.</p>
      </div>
    </div>
  );
}

// ─── PostgreSQL Section ───────────────────────────────────────────────────────

function PostgresSection({ data, onSaved }: { data: SettingsData['db']; onSaved: () => void }) {
  const [form, setForm] = useState({
    host: data.host,
    port: String(data.port),
    name: data.name,
    user: data.user,
    password: '',
  });
  const [show, setShow]     = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved]   = useState(false);
  const [error, setError]   = useState('');

  function set(key: keyof typeof form) {
    return (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm((prev) => ({ ...prev, [key]: e.target.value }));
  }

  const original = { host: data.host, port: String(data.port), name: data.name, user: data.user, password: '' };
  const isDirty = JSON.stringify(form) !== JSON.stringify(original);

  async function handleSave() {
    setSaving(true);
    setError('');
    try {
      await apiFetch('/api/settings/db', {
        method: 'PUT',
        body: JSON.stringify({
          host: form.host,
          port: parseInt(form.port, 10),
          name: form.name,
          user: form.user,
          ...(form.password.trim() ? { password: form.password.trim() } : {}),
        }),
      });
      setForm((f) => ({ ...f, password: '' }));
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
      onSaved();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="border rounded-xl p-5 space-y-4">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg bg-orange-500/10 flex items-center justify-center shrink-0">
          <Database className="w-5 h-5 text-orange-600" />
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <h2 className="font-semibold text-sm">PostgreSQL</h2>
            <SourceBadge source={data.source} />
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            Credenciales de conexión a la base de datos
          </p>
        </div>
      </div>

      {/* Warning */}
      <div className="flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2.5 text-xs text-amber-800">
        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
        <span>Los cambios de PostgreSQL requieren <strong>reiniciar el servidor</strong> para aplicarse.</span>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {/* Host */}
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground">Host</label>
          <input
            value={form.host}
            onChange={set('host')}
            className="w-full border rounded-md px-3 py-2 text-sm bg-background focus:outline-none focus:ring-1 focus:ring-primary"
          />
        </div>
        {/* Port */}
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground">Puerto</label>
          <input
            value={form.port}
            onChange={set('port')}
            type="number"
            className="w-full border rounded-md px-3 py-2 text-sm bg-background focus:outline-none focus:ring-1 focus:ring-primary"
          />
        </div>
        {/* Database name */}
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground">Base de datos</label>
          <input
            value={form.name}
            onChange={set('name')}
            className="w-full border rounded-md px-3 py-2 text-sm bg-background focus:outline-none focus:ring-1 focus:ring-primary"
          />
        </div>
        {/* User */}
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground">Usuario</label>
          <input
            value={form.user}
            onChange={set('user')}
            className="w-full border rounded-md px-3 py-2 text-sm bg-background focus:outline-none focus:ring-1 focus:ring-primary"
          />
        </div>
        {/* Password */}
        <div className="col-span-2 space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground">Contraseña</label>
          <div className="relative">
            <input
              type={show ? 'text' : 'password'}
              value={form.password}
              onChange={set('password')}
              placeholder={data.passwordSet ? 'Nueva contraseña (dejar vacío para mantener la actual)' : 'Contraseña'}
              className="w-full border rounded-md px-3 py-2 text-sm pr-10 bg-background placeholder:text-muted-foreground/50 focus:outline-none focus:ring-1 focus:ring-primary"
            />
            <button
              type="button"
              onClick={() => setShow((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>

      {error && <p className="text-xs text-destructive">{error}</p>}

      <div className="flex items-center gap-2 pt-1">
        <Button size="sm" onClick={handleSave} disabled={saving || !isDirty} className="gap-1.5">
          {saving
            ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
            : saved
            ? <CheckCircle2 className="w-3.5 h-3.5" />
            : <Save className="w-3.5 h-3.5" />}
          {saved ? 'Guardado' : 'Guardar'}
        </Button>
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function Settings() {
  const [data, setData]       = useState<SettingsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState('');

  function load() {
    setLoading(true);
    apiFetch<SettingsData>('/api/settings')
      .then(setData)
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }

  useEffect(() => { load(); }, []);

  return (
    <div className="p-6 max-w-2xl space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <Settings2 className="w-8 h-8 text-primary mt-0.5 shrink-0" />
          <div>
            <h1 className="text-2xl font-bold">Configuración</h1>
            <p className="text-muted-foreground text-sm mt-0.5">
              Credenciales de servicios externos. Se guardan localmente y no se suben al repositorio.
            </p>
          </div>
        </div>
        <Button variant="ghost" size="sm" onClick={load} className="gap-1.5 text-muted-foreground">
          <RefreshCw className="w-3.5 h-3.5" /> Recargar
        </Button>
      </div>

      {loading && <p className="text-sm text-muted-foreground">Cargando configuración...</p>}
      {error   && <p className="text-sm text-destructive">{error}</p>}

      {data && (
        <div className="space-y-4">
          <AnthropicSection data={data.anthropic} onSaved={load} />
          <PostgresSection  data={data.db}        onSaved={load} />
        </div>
      )}
    </div>
  );
}
