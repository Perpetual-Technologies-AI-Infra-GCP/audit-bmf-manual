import { Button } from '@/components/ui/button';
import { FileUploadCard } from '@/components/FileUploadCard';
import { googleAdsMiddleFiles } from '@/lib/file-requirements';
import { type AuditConfig, type UploadedFile } from '@/lib/audit-config';
import { api } from '@/lib/api';

interface FileUploadStepProps {
  config: AuditConfig;
  auditId: string;
  onChange: (partial: Partial<AuditConfig>) => void;
  onNext: () => void;
  onBack: () => void;
}

export function FileUploadStep({ config, auditId, onChange, onNext, onBack }: FileUploadStepProps) {
  const requiredFiles = googleAdsMiddleFiles.filter((f) => f.required);
  const optionalFiles = googleAdsMiddleFiles.filter((f) => !f.required);

  const getUploadedFile = (key: string) =>
    config.files.find((f) => f.fileKey === key);

  const handleFileSelect = async (key: string, file: File) => {
    // Immediately set 'uploading' state
    const optimistic: UploadedFile = {
      id: crypto.randomUUID(),
      fileKey: key,
      fileName: file.name,
      fileSize: file.size,
      file,
      status: 'uploading',
    };
    onChange({ files: [...config.files.filter((f) => f.fileKey !== key), optimistic] });

    try {
      const result = await api.uploadFile(auditId, key, file);
      const uploaded: UploadedFile = {
        id: optimistic.id,
        fileKey: key,
        fileName: result.file_name,
        fileSize: result.file_size,
        file: null,
        status: 'uploaded',
        backendFileId: result.id,
        parsedRows: result.parsed_rows,
      };
      onChange({ files: [...config.files.filter((f) => f.fileKey !== key), uploaded] });
    } catch (err) {
      const failed: UploadedFile = {
        id: optimistic.id,
        fileKey: key,
        fileName: file.name,
        fileSize: file.size,
        file,
        status: 'error',
        errorMessage: err instanceof Error ? err.message : 'Error al subir',
      };
      onChange({ files: [...config.files.filter((f) => f.fileKey !== key), failed] });
    }
  };

  const handleFileRemove = async (key: string) => {
    const existing = config.files.find((f) => f.fileKey === key);
    // Remove from local state immediately
    onChange({ files: config.files.filter((f) => f.fileKey !== key) });
    // Delete from backend if it was uploaded
    if (existing?.status === 'uploaded') {
      api.deleteFile(auditId, key).catch(console.error);
    }
  };

  const allRequiredUploaded = requiredFiles.every((req) =>
    config.files.some((f) => f.fileKey === req.key && f.status === 'uploaded'),
  );

  const uploadedCount = config.files.filter((f) => f.status === 'uploaded').length;
  const totalRequired = requiredFiles.length;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold">Carga de archivos</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Sube los exports de Google Ads. Los archivos requeridos ({totalRequired}) son
          obligatorios para continuar.
        </p>
        <p className="text-xs text-muted-foreground mt-1">
          {uploadedCount} de {googleAdsMiddleFiles.length} archivos cargados
        </p>
      </div>

      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-foreground">Archivos requeridos</h3>
        {requiredFiles.map((req) => (
          <FileUploadCard
            key={req.key}
            requirement={req}
            uploadedFile={getUploadedFile(req.key)}
            onFileSelect={(file) => handleFileSelect(req.key, file)}
            onFileRemove={() => handleFileRemove(req.key)}
          />
        ))}
      </div>

      <div className="space-y-3">
        <div>
          <h3 className="text-sm font-semibold text-foreground">Archivos opcionales</h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Si no se cargan, esos workstreams se evaluarán con data limitada.
          </p>
        </div>
        {optionalFiles.map((req) => (
          <FileUploadCard
            key={req.key}
            requirement={req}
            uploadedFile={getUploadedFile(req.key)}
            onFileSelect={(file) => handleFileSelect(req.key, file)}
            onFileRemove={() => handleFileRemove(req.key)}
          />
        ))}
      </div>

      <div className="flex justify-between pt-2">
        <Button variant="outline" onClick={onBack}>
          Atrás
        </Button>
        <Button disabled={!allRequiredUploaded} onClick={onNext}>
          Continuar
        </Button>
      </div>
    </div>
  );
}
