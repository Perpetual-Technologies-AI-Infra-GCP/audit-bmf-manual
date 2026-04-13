import { cn } from "@/lib/utils";

interface StatusBadgeProps {
  status: "connected" | "disconnected" | "completed" | "pending" | "running" | "error";
  label?: string;
}

const statusConfig = {
  connected: { dot: "bg-success", text: "Conectada", textColor: "text-success" },
  disconnected: { dot: "bg-muted-foreground", text: "Desconectada", textColor: "text-muted-foreground" },
  completed: { dot: "bg-success", text: "Completada", textColor: "text-success" },
  pending: { dot: "bg-muted-foreground", text: "Pendiente", textColor: "text-muted-foreground" },
  running: { dot: "bg-primary animate-pulse-slow", text: "En progreso", textColor: "text-primary" },
  error: { dot: "bg-destructive", text: "Error", textColor: "text-destructive" },
};

export function StatusBadge({ status, label }: StatusBadgeProps) {
  const config = statusConfig[status];
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-sm", config.textColor)}>
      <span className={cn("w-2 h-2 rounded-full", config.dot)} />
      {label ?? config.text}
    </span>
  );
}
