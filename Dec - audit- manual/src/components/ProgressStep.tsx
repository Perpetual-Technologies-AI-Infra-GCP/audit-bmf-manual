import { cn } from "@/lib/utils";
import { Check, Clock, Loader2 } from "lucide-react";

interface ProgressStepProps {
  name: string;
  status: "pending" | "running" | "completed";
}

export function ProgressStep({ name, status }: ProgressStepProps) {
  return (
    <div className={cn(
      "border rounded-lg p-3 flex items-center gap-2 text-sm transition-colors",
      status === "completed" && "border-success/30 bg-success/5",
      status === "running" && "border-primary/30 bg-primary/5",
      status === "pending" && "border-border bg-card",
    )}>
      {status === "pending" && <Clock className="w-4 h-4 text-muted-foreground shrink-0" />}
      {status === "running" && <Loader2 className="w-4 h-4 text-primary animate-spin shrink-0" />}
      {status === "completed" && <Check className="w-4 h-4 text-success shrink-0" />}
      <span className={cn(
        status === "pending" && "text-muted-foreground",
        status === "running" && "text-primary font-medium",
        status === "completed" && "text-success",
      )}>
        {name}
      </span>
    </div>
  );
}
