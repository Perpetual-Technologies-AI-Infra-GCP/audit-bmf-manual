import { type AuditConfig, industryOptions, conversionObjectiveLabels, type ConversionObjective } from '@/lib/audit-config';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface ClientContextFormProps {
  config: AuditConfig;
  onChange: (partial: Partial<AuditConfig>) => void;
  onNext: () => void;
}

export function ClientContextForm({ config, onChange, onNext }: ClientContextFormProps) {
  const isValid =
    config.clientName.trim() !== '' &&
    config.industry !== '' &&
    config.businessObjective.trim() !== '' &&
    config.conversionObjective !== '' &&
    (config.conversionObjective !== 'other' || config.conversionObjectiveOther.trim() !== '');

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-foreground">Contexto del cliente</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Esta información guiará al agente para personalizar el análisis.
        </p>
      </div>

      <div className="space-y-5">
        {/* Nombre del cliente */}
        <div className="space-y-1.5">
          <label className="text-sm font-medium">
            Nombre del cliente <span className="text-destructive">*</span>
          </label>
          <input
            type="text"
            value={config.clientName}
            onChange={(e) => onChange({ clientName: e.target.value })}
            placeholder="Ej: UTP - Universidad Tecnológica del Perú"
            className="w-full border rounded-lg px-3 py-2.5 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition"
          />
        </div>

        {/* Rubro / Industria */}
        <div className="space-y-1.5">
          <label className="text-sm font-medium">
            Rubro / Industria <span className="text-destructive">*</span>
          </label>
          <Select value={config.industry} onValueChange={(v) => onChange({ industry: v })}>
            <SelectTrigger>
              <SelectValue placeholder="Seleccionar industria" />
            </SelectTrigger>
            <SelectContent>
              {industryOptions.map((opt) => (
                <SelectItem key={opt} value={opt}>
                  {opt}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Objetivo de negocio */}
        <div className="space-y-1.5">
          <label className="text-sm font-medium">
            Objetivo de negocio principal <span className="text-destructive">*</span>
          </label>
          <textarea
            value={config.businessObjective}
            onChange={(e) => onChange({ businessObjective: e.target.value })}
            placeholder="Ej: Incrementar matrícula de nuevos alumnos en pregrado"
            rows={3}
            className="w-full border rounded-lg px-3 py-2.5 text-sm bg-background resize-none focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition"
          />
        </div>

        {/* Objetivo de conversión */}
        <div className="space-y-1.5">
          <label className="text-sm font-medium">
            Objetivo de conversión digital principal <span className="text-destructive">*</span>
          </label>
          <Select
            value={config.conversionObjective}
            onValueChange={(v) => onChange({ conversionObjective: v as ConversionObjective })}
          >
            <SelectTrigger>
              <SelectValue placeholder="Seleccionar objetivo de conversión" />
            </SelectTrigger>
            <SelectContent>
              {(Object.entries(conversionObjectiveLabels) as [ConversionObjective, string][]).map(
                ([key, label]) => (
                  <SelectItem key={key} value={key}>
                    {label}
                  </SelectItem>
                ),
              )}
            </SelectContent>
          </Select>
          {config.conversionObjective === 'other' && (
            <input
              type="text"
              value={config.conversionObjectiveOther}
              onChange={(e) => onChange({ conversionObjectiveOther: e.target.value })}
              placeholder="Especificar objetivo de conversión"
              className="w-full border rounded-lg px-3 py-2.5 text-sm bg-background mt-2 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition"
            />
          )}
        </div>

        {/* Tipo de análisis */}
        <div className="space-y-2">
          <label className="text-sm font-medium">
            Tipo de análisis <span className="text-destructive">*</span>
          </label>
          <div className="grid grid-cols-2 gap-3">
            {[
              {
                value: 'complete' as const,
                label: 'Auditoría completa',
                desc: 'Evalúa los 14 workstreams del framework DEC',
              },
              {
                value: 'focused' as const,
                label: 'Auditoría focalizada',
                desc: 'Selección manual de workstreams específicos',
              },
            ].map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => onChange({ analysisType: opt.value })}
                className={`border rounded-lg p-4 text-left transition-colors ${
                  config.analysisType === opt.value
                    ? 'border-primary ring-2 ring-primary/20 bg-primary/5'
                    : 'hover:border-primary/50'
                }`}
              >
                <p className="font-medium text-sm">{opt.label}</p>
                <p className="text-xs text-muted-foreground mt-1">{opt.desc}</p>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex justify-end pt-2">
        <Button disabled={!isValid} onClick={onNext}>
          Continuar
        </Button>
      </div>
    </div>
  );
}
