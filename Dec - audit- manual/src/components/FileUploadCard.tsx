import { useRef, useState } from 'react';
import { Upload, X, CheckCircle2, Info, Loader2, AlertCircle } from 'lucide-react';
import { type FileRequirement } from '@/lib/file-requirements';
import { type UploadedFile } from '@/lib/audit-config';
import { cn } from '@/lib/utils';

interface FileUploadCardProps {
  requirement: FileRequirement;
  uploadedFile?: UploadedFile;
  onFileSelect: (file: File) => void;
  onFileRemove: () => void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const ACCEPTED_EXTENSIONS = ['.csv', '.xlsx', '.xls'];

export function FileUploadCard({
  requirement,
  uploadedFile,
  onFileSelect,
  onFileRemove,
}: FileUploadCardProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [showInstructions, setShowInstructions] = useState(false);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file && isValidFile(file)) {
      onFileSelect(file);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onFileSelect(file);
    e.target.value = '';
  };

  const isValidFile = (file: File): boolean => {
    const ext = '.' + file.name.split('.').pop()?.toLowerCase();
    return ACCEPTED_EXTENSIONS.includes(ext);
  };

  return (
    <div
      className={cn(
        'border rounded-xl p-4 transition-colors',
        uploadedFile?.status === 'uploaded'
          ? 'border-success/40 bg-success/5'
          : uploadedFile?.status === 'uploading'
            ? 'border-primary/30 bg-primary/5'
            : uploadedFile?.status === 'error'
              ? 'border-destructive/30 bg-destructive/5'
              : isDragging
                ? 'border-primary bg-primary/5'
                : 'bg-card',
      )}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-medium text-sm">{requirement.label}</span>
            <span
              className={cn(
                'text-[10px] font-semibold px-2 py-0.5 rounded-full',
                requirement.required
                  ? 'bg-destructive/10 text-destructive'
                  : 'bg-secondary text-muted-foreground',
              )}
            >
              {requirement.required ? 'REQUERIDO' : 'OPCIONAL'}
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
            {requirement.description}
          </p>
        </div>
      </div>

      {/* Uploading state */}
      {uploadedFile?.status === 'uploading' && (
        <div className="flex items-center gap-3 bg-primary/5 border border-primary/20 rounded-lg px-3 py-2">
          <Loader2 className="w-4 h-4 text-primary animate-spin shrink-0" />
          <div className="min-w-0">
            <p className="text-sm font-medium truncate">{uploadedFile.fileName}</p>
            <p className="text-xs text-muted-foreground">Subiendo...</p>
          </div>
        </div>
      )}

      {/* Error state */}
      {uploadedFile?.status === 'error' && (
        <div className="space-y-1">
          <div className="flex items-center gap-3 bg-destructive/5 border border-destructive/20 rounded-lg px-3 py-2">
            <AlertCircle className="w-4 h-4 text-destructive shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-destructive truncate">{uploadedFile.fileName}</p>
              <p className="text-xs text-muted-foreground">{uploadedFile.errorMessage ?? 'Error al subir'}</p>
            </div>
            <button
              onClick={onFileRemove}
              className="ml-2 p-1 rounded hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Uploaded state */}
      {uploadedFile?.status === 'uploaded' && (
        <div className="flex items-center justify-between bg-success/10 border border-success/20 rounded-lg px-3 py-2">
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2 className="w-4 h-4 text-success shrink-0" />
            <div className="min-w-0">
              <p className="text-sm font-medium text-success truncate">{uploadedFile.fileName}</p>
              <p className="text-xs text-muted-foreground">
                {formatBytes(uploadedFile.fileSize)}
                {uploadedFile.parsedRows != null && ` · ${uploadedFile.parsedRows.toLocaleString()} filas`}
              </p>
            </div>
          </div>
          <button
            onClick={onFileRemove}
            className="ml-2 p-1 rounded hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Drop zone — shown when no file or on error (to retry) */}
      {(!uploadedFile || uploadedFile.status === 'error') && (
        /* Drop zone */
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => inputRef.current?.click()}
          className={cn(
            'border-2 border-dashed rounded-lg px-4 py-5 text-center cursor-pointer transition-colors',
            isDragging
              ? 'border-primary bg-primary/5'
              : 'border-border hover:border-primary/60 hover:bg-primary/5',
          )}
        >
          <Upload className="w-5 h-5 mx-auto mb-2 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">
            Arrastra un archivo aquí o{' '}
            <span className="text-primary font-medium">seleccionar</span>
          </p>
          <p className="text-xs text-muted-foreground/60 mt-1">
            {ACCEPTED_EXTENSIONS.join(', ')}
          </p>
          <input
            ref={inputRef}
            type="file"
            accept={ACCEPTED_EXTENSIONS.join(',')}
            className="hidden"
            onChange={handleInputChange}
          />
        </div>
      )}

      {/* Alimenta workstreams */}
      <div className="mt-3 flex items-start gap-2">
        <span className="text-xs text-muted-foreground shrink-0">Alimenta:</span>
        <div className="flex flex-wrap gap-1">
          {requirement.feedsWorkstreams.map((ws) => (
            <span
              key={ws}
              className="text-[10px] bg-secondary text-muted-foreground px-1.5 py-0.5 rounded font-mono"
            >
              {ws}
            </span>
          ))}
        </div>
      </div>

      {/* Export instructions */}
      <button
        onClick={() => setShowInstructions((v) => !v)}
        className="mt-2 flex items-center gap-1 text-xs text-primary/70 hover:text-primary transition-colors"
      >
        <Info className="w-3 h-3" />
        ¿Cómo exportar este archivo?
      </button>
      {showInstructions && (
        <p className="mt-1.5 text-xs text-muted-foreground bg-secondary/50 rounded-lg px-3 py-2 leading-relaxed">
          {requirement.exportInstructions}
        </p>
      )}
    </div>
  );
}
