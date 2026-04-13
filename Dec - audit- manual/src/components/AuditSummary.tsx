import { Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { type AuditConfig, conversionObjectiveLabels, layerLabels, platformLabels } from '@/lib/audit-config';
import { workstreamDefinitions } from '@/lib/workstream-definitions';
import { googleAdsMiddleFiles } from '@/lib/file-requirements';

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

interface AuditSummaryProps {
  config: AuditConfig;
  onExecute: () => void;
  onBack: () => void;
  executing?: boolean;
}

export function AuditSummary({ config, onExecute, onBack, executing = false }: AuditSummaryProps) {
  const displayedWorkstreams =
    config.analysisType === 'focused' && config.selectedWorkstreams.length > 0
      ? workstreamDefinitions.filter((ws) => config.selectedWorkstreams.includes(ws.id))
      : workstreamDefinitions;

  const conversionLabel =
    config.conversionObjective === 'other'
      ? config.conversionObjectiveOther
      : config.conversionObjective
        ? conversionObjectiveLabels[config.conversionObjective]
        : '—';

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold">Resumen y confirmación</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Revisa la configuración antes de ejecutar la auditoría.
        </p>
      </div>

      {/* Contexto del cliente */}
      <div className="border rounded-xl p-5 space-y-3">
        <h3 className="text-sm font-semibold text-foreground">Contexto del cliente</h3>
        <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
          <span className="text-muted-foreground">Cliente</span>
          <span className="font-medium">{config.clientName}</span>
          <span className="text-muted-foreground">Industria</span>
          <span>{config.industry}</span>
          <span className="text-muted-foreground">Objetivo de negocio</span>
          <span className="leading-snug">{config.businessObjective}</span>
          <span className="text-muted-foreground">Objetivo de conversión</span>
          <span>{conversionLabel}</span>
          <span className="text-muted-foreground">Tipo de análisis</span>
          <span>
            {config.analysisType === 'complete' ? 'Auditoría completa' : 'Auditoría focalizada'}
          </span>
        </div>
      </div>

      {/* Configuración */}
      <div className="border rounded-xl p-5 space-y-3">
        <h3 className="text-sm font-semibold text-foreground">Configuración</h3>
        <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
          <span className="text-muted-foreground">Capa</span>
          <span className="font-medium">{layerLabels[config.layer]}</span>
          <span className="text-muted-foreground">Plataforma</span>
          <span>{platformLabels[config.platform]}</span>
        </div>
        <div className="mt-3 space-y-1.5">
          <p className="text-xs font-medium text-muted-foreground">Archivos cargados</p>
          {config.files.length === 0 ? (
            <p className="text-xs text-muted-foreground">—</p>
          ) : (
            config.files.map((f) => {
              const req = googleAdsMiddleFiles.find((r) => r.key === f.fileKey);
              return (
                <div key={f.id} className="flex items-center justify-between text-xs">
                  <span className="text-foreground">{req?.label ?? f.fileKey}</span>
                  <span className="text-muted-foreground font-mono">
                    {f.fileName} ({formatBytes(f.fileSize)})
                  </span>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Workstreams */}
      <div className="border rounded-xl p-5 space-y-3">
        <h3 className="text-sm font-semibold text-foreground">
          Workstreams a ejecutar ({displayedWorkstreams.length})
        </h3>
        <div className="grid grid-cols-2 gap-2">
          {displayedWorkstreams.map((ws) => (
            <div key={ws.id} className="flex items-start gap-2 text-sm">
              <span className="text-xs bg-secondary rounded px-1.5 py-0.5 font-mono shrink-0 mt-0.5">
                {ws.id}
              </span>
              <span className="text-muted-foreground leading-snug">{ws.shortName}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="flex justify-between pt-2">
        <Button variant="outline" onClick={onBack}>
          Atrás
        </Button>
        <Button size="lg" className="gap-2 bg-primary hover:bg-primary/90" onClick={onExecute} disabled={executing}>
          <Play className="w-4 h-4" />
          {executing ? 'Iniciando...' : 'Ejecutar auditoría'}
        </Button>
      </div>
    </div>
  );
}
