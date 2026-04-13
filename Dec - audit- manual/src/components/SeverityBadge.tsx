import { cn } from "@/lib/utils";

interface SeverityBadgeProps {
  severity: "critical" | "warning" | "info" | "ok";
}

const config = {
  critical: { label: "🔴 CRÍTICO", className: "bg-destructive/10 text-destructive border-destructive/20" },
  warning: { label: "🟡 REVISAR", className: "bg-warning/10 text-warning border-warning/20" },
  info: { label: "🔵 INFO", className: "bg-primary/10 text-primary border-primary/20" },
  ok: { label: "🟢 OK", className: "bg-success/10 text-success border-success/20" },
};

export function SeverityBadge({ severity }: SeverityBadgeProps) {
  const c = config[severity];
  return (
    <span className={cn("inline-flex items-center text-xs font-medium px-2 py-0.5 rounded border", c.className)}>
      {c.label}
    </span>
  );
}
