import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { StepIndicator } from '@/components/StepIndicator';
import { ClientContextForm } from '@/components/ClientContextForm';
import { LayerSelector } from '@/components/LayerSelector';
import { PlatformSelector } from '@/components/PlatformSelector';
import { FileUploadStep } from '@/components/FileUploadStep';
import { AuditSummary } from '@/components/AuditSummary';
import { defaultAuditConfig, type AuditConfig } from '@/lib/audit-config';
import { api } from '@/lib/api';

const STEPS = [
  { label: 'Contexto' },
  { label: 'Capa' },
  { label: 'Plataforma' },
  { label: 'Archivos' },
  { label: 'Confirmar' },
];

export default function NewAudit() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [config, setConfig] = useState<AuditConfig>(defaultAuditConfig);
  const [auditId, setAuditId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');
  const [executing, setExecuting] = useState(false);

  const updateConfig = (partial: Partial<AuditConfig>) => {
    setConfig((prev) => ({ ...prev, ...partial }));
  };

  // Step 2 → 3: create audit in backend before uploading files
  const handlePlatformNext = async () => {
    setCreateError('');
    setCreating(true);
    try {
      const audit = await api.createAudit({
        clientName: config.clientName,
        industry: config.industry,
        businessObjective: config.businessObjective || undefined,
        conversionObjective: config.conversionObjective || undefined,
        analysisType: config.analysisType,
        platform: config.platform,
        layer: config.layer,
      });
      setAuditId(audit.id);
      setStep(3);
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : 'Error al crear la auditoría');
    } finally {
      setCreating(false);
    }
  };

  const handleExecute = async () => {
    if (!auditId) return;
    setExecuting(true);
    try {
      await api.executeAudit(auditId);
      navigate(`/audit/${auditId}/running`);
    } catch (err) {
      console.error('Execute error:', err);
      // Navigate anyway — backend might have started it
      navigate(`/audit/${auditId}/running`);
    } finally {
      setExecuting(false);
    }
  };

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl font-bold">Nueva auditoría manual</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Sube los exports de Google Ads y el agente DEC analizará tu cuenta.
        </p>
      </div>

      <StepIndicator steps={STEPS} currentStep={step} />

      <div className="bg-card border rounded-xl p-6">
        {step === 0 && (
          <ClientContextForm
            config={config}
            onChange={updateConfig}
            onNext={() => setStep(1)}
          />
        )}
        {step === 1 && (
          <LayerSelector
            config={config}
            onChange={updateConfig}
            onNext={() => setStep(2)}
            onBack={() => setStep(0)}
          />
        )}
        {step === 2 && (
          <div className="space-y-4">
            <PlatformSelector
              config={config}
              onChange={updateConfig}
              onNext={handlePlatformNext}
              onBack={() => setStep(1)}
            />
            {createError && (
              <p className="text-sm text-destructive bg-destructive/10 rounded-lg px-3 py-2">
                {createError}
              </p>
            )}
            {creating && (
              <p className="text-sm text-muted-foreground text-center">Creando auditoría...</p>
            )}
          </div>
        )}
        {step === 3 && auditId && (
          <FileUploadStep
            config={config}
            auditId={auditId}
            onChange={updateConfig}
            onNext={() => setStep(4)}
            onBack={() => setStep(2)}
          />
        )}
        {step === 4 && (
          <AuditSummary
            config={config}
            onExecute={handleExecute}
            onBack={() => setStep(3)}
            executing={executing}
          />
        )}
      </div>
    </div>
  );
}
