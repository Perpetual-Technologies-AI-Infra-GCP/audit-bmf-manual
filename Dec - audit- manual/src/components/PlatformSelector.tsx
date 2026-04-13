import { Button } from '@/components/ui/button';
import { type AuditConfig, type AuditPlatform } from '@/lib/audit-config';
import { cn } from '@/lib/utils';

interface PlatformSelectorProps {
  config: AuditConfig;
  onChange: (partial: Partial<AuditConfig>) => void;
  onNext: () => void;
  onBack: () => void;
}

const platforms: {
  id: AuditPlatform;
  label: string;
  available: boolean;
  logo: React.ReactNode;
}[] = [
  {
    id: 'google_ads',
    label: 'Google Ads',
    available: true,
    logo: (
      <svg viewBox="0 0 48 48" className="w-10 h-10" fill="none">
        <path d="M24 4L44 38H4L24 4Z" fill="#FBBC04" />
        <path d="M4 38L14 20L24 38H4Z" fill="#34A853" />
        <path d="M44 38L34 20L24 38H44Z" fill="#4285F4" />
        <circle cx="24" cy="38" r="6" fill="#EA4335" />
      </svg>
    ),
  },
  {
    id: 'meta_ads',
    label: 'Meta Ads',
    available: false,
    logo: (
      <svg viewBox="0 0 48 48" className="w-10 h-10" fill="none">
        <path
          d="M6 24C6 14.06 14.06 6 24 6C33.94 6 42 14.06 42 24C42 33.94 33.94 42 24 42C14.06 42 6 33.94 6 24Z"
          fill="#1877F2"
        />
        <path
          d="M26 25.5H29.5L30 22H26V20C26 19 26.5 18 28 18H30V15C30 15 28.7 14.8 27.4 14.8C24.3 14.8 22 16.8 22 20V22H18.5V25.5H22V34H26V25.5Z"
          fill="white"
        />
      </svg>
    ),
  },
  {
    id: 'tiktok_ads',
    label: 'TikTok Ads',
    available: false,
    logo: (
      <svg viewBox="0 0 48 48" className="w-10 h-10" fill="none">
        <rect width="48" height="48" rx="10" fill="#010101" />
        <path
          d="M33 18.5C31.3 17.4 30.1 15.6 29.8 13.5H26.5V30C26.5 31.4 25.4 32.5 24 32.5C22.6 32.5 21.5 31.4 21.5 30C21.5 28.6 22.6 27.5 24 27.5C24.3 27.5 24.6 27.6 24.8 27.6V24.2C24.6 24.2 24.3 24.1 24 24.1C20.7 24.1 18 26.8 18 30.1C18 33.4 20.7 36.1 24 36.1C27.3 36.1 30 33.4 30 30.1V22C31.4 22.9 33.1 23.5 35 23.5V20.2C34 20.2 33.4 19.5 33 18.5Z"
          fill="white"
        />
        <path
          d="M35 18.5C33.3 17.4 32.1 15.6 31.8 13.5H28.5V30C28.5 31.4 27.4 32.5 26 32.5C24.6 32.5 23.5 31.4 23.5 30C23.5 28.6 24.6 27.5 26 27.5C26.3 27.5 26.6 27.6 26.8 27.6V24.2C26.6 24.2 26.3 24.1 26 24.1C22.7 24.1 20 26.8 20 30.1C20 33.4 22.7 36.1 26 36.1C29.3 36.1 32 33.4 32 30.1V22C33.4 22.9 35.1 23.5 37 23.5V20.2C36 20.2 35.4 19.5 35 18.5Z"
          fill="#EE1D52"
          opacity="0.8"
        />
      </svg>
    ),
  },
  {
    id: 'dv360',
    label: 'DV360',
    available: false,
    logo: (
      <svg viewBox="0 0 48 48" className="w-10 h-10" fill="none">
        <rect width="48" height="48" rx="8" fill="#1A73E8" />
        <text x="24" y="30" textAnchor="middle" fill="white" fontSize="12" fontWeight="bold">
          DV
        </text>
      </svg>
    ),
  },
];

export function PlatformSelector({ config, onChange, onNext, onBack }: PlatformSelectorProps) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold">Plataforma publicitaria</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Selecciona la plataforma de los archivos que vas a auditar.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {platforms.map((p) => (
          <button
            key={p.id}
            disabled={!p.available}
            onClick={() => onChange({ platform: p.id })}
            className={cn(
              'relative border rounded-xl p-6 flex flex-col items-center gap-3 transition-colors',
              p.available && config.platform === p.id
                ? 'border-primary ring-2 ring-primary/20 bg-primary/5'
                : p.available
                  ? 'hover:border-primary/50 cursor-pointer'
                  : 'opacity-40 cursor-not-allowed bg-secondary/50',
            )}
          >
            {!p.available && (
              <span className="absolute top-3 right-3 text-[10px] bg-secondary text-muted-foreground px-2 py-0.5 rounded-full font-medium">
                Próximamente
              </span>
            )}
            {p.logo}
            <span className="font-semibold text-sm">{p.label}</span>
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
