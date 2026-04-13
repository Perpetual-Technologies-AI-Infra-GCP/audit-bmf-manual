import { cn } from "@/lib/utils";

interface KPICardProps {
  label: string;
  value: string;
  color?: "destructive" | "warning" | "success" | "default";
}

export function KPICard({ label, value, color = "default" }: KPICardProps) {
  const valueColor = {
    destructive: "text-destructive",
    warning: "text-warning",
    success: "text-success",
    default: "text-foreground",
  };

  return (
    <div className="bg-card rounded-lg border p-3 text-center min-w-0">
      <p className={cn("text-lg font-bold tabular-nums", valueColor[color])}>{value}</p>
      <p className="text-xs text-muted-foreground mt-0.5 truncate">{label}</p>
    </div>
  );
}
