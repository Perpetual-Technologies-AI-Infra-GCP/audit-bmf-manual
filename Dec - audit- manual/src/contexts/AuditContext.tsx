import { createContext, useContext, useState, type ReactNode } from 'react';
import { defaultAuditConfig, type AuditConfig } from '@/lib/audit-config';

interface AuditContextValue {
  config: AuditConfig;
  setConfig: React.Dispatch<React.SetStateAction<AuditConfig>>;
  updateConfig: (partial: Partial<AuditConfig>) => void;
  reset: () => void;
}

const AuditContext = createContext<AuditContextValue | null>(null);

export function AuditProvider({ children }: { children: ReactNode }) {
  const [config, setConfig] = useState<AuditConfig>(defaultAuditConfig);

  const updateConfig = (partial: Partial<AuditConfig>) => {
    setConfig((prev) => ({ ...prev, ...partial }));
  };

  const reset = () => setConfig(defaultAuditConfig);

  return (
    <AuditContext.Provider value={{ config, setConfig, updateConfig, reset }}>
      {children}
    </AuditContext.Provider>
  );
}

export function useAudit(): AuditContextValue {
  const ctx = useContext(AuditContext);
  if (!ctx) throw new Error('useAudit must be used within AuditProvider');
  return ctx;
}
