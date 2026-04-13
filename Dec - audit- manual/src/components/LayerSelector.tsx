import { Database, BarChart3, Palette } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { type AuditConfig, type Layer } from '@/lib/audit-config';
import { cn } from '@/lib/utils';

interface LayerSelectorProps {
  config: AuditConfig;
  onChange: (partial: Partial<AuditConfig>) => void;
  onNext: () => void;
  onBack: () => void;
}

const layers: {
  id: Layer;
  label: string;
  tagline: string;
  description: string;
  available: boolean;
  icon: React.ReactNode;
}[] = [
  {
    id: 'back',
    label: 'Back',
    tagline: 'Fundamentos',
    description: 'Tracking, atribución e infraestructura de medición (GA4 & GTM)',
    available: false,
    icon: <Database className="w-7 h-7" />,
  },
  {
    id: 'middle',
    label: 'Middle',
    tagline: 'Estrategia operativa',
    description: 'Keywords, bidding, estructura de campañas y audiencias',
    available: true,
    icon: <BarChart3 className="w-7 h-7" />,
  },
  {
    id: 'front',
    label: 'Front',
    tagline: 'Creatividad y mensaje',
    description: 'Assets, copy, landing pages y experiencia del usuario',
    available: false,
    icon: <Palette className="w-7 h-7" />,
  },
];

export function LayerSelector({ config, onChange, onNext, onBack }: LayerSelectorProps) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold">Tipo de auditoría</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Elige qué capa del framework DEC quieres auditar.
        </p>
      </div>

      <div className="grid grid-cols-3 gap-4">
        {layers.map((layer) => (
          <button
            key={layer.id}
            disabled={!layer.available}
            onClick={() => onChange({ layer: layer.id })}
            className={cn(
              'relative border rounded-xl p-5 text-left transition-colors',
              layer.available && config.layer === layer.id
                ? 'border-primary ring-2 ring-primary/20 bg-primary/5'
                : layer.available
                  ? 'hover:border-primary/50 cursor-pointer'
                  : 'opacity-50 cursor-not-allowed bg-secondary/50',
            )}
          >
            {!layer.available && (
              <span className="absolute top-3 right-3 text-[10px] bg-secondary text-muted-foreground px-2 py-0.5 rounded-full font-medium">
                Próximamente
              </span>
            )}
            <div
              className={cn(
                'mb-3',
                layer.available && config.layer === layer.id
                  ? 'text-primary'
                  : 'text-muted-foreground',
              )}
            >
              {layer.icon}
            </div>
            <p className="font-semibold text-sm">{layer.label}</p>
            <p className="text-xs font-medium text-muted-foreground mt-0.5">{layer.tagline}</p>
            <p className="text-xs text-muted-foreground mt-2 leading-relaxed">{layer.description}</p>
          </button>
        ))}
      </div>

      <div className="flex justify-between pt-2">
        <Button variant="outline" onClick={onBack}>
          Atrás
        </Button>
        <Button onClick={onNext}>Continuar</Button>
      </div>
    </div>
  );
}
