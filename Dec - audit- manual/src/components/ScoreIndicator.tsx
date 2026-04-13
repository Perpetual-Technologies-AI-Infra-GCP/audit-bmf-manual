import { cn } from "@/lib/utils";

interface ScoreIndicatorProps {
  score: number;
  maxScore?: number;
  size?: "sm" | "md" | "lg";
}

export function ScoreIndicator({ score, maxScore = 5, size = "md" }: ScoreIndicatorProps) {
  const getColor = () => {
    if (score < 2.5) return "bg-destructive text-destructive-foreground";
    if (score <= 3.5) return "bg-warning text-warning-foreground";
    return "bg-success text-success-foreground";
  };

  const sizeClasses = {
    sm: "w-8 h-8 text-xs",
    md: "w-12 h-12 text-sm font-semibold",
    lg: "w-20 h-20 text-xl font-bold",
  };

  return (
    <div className={cn("rounded-full flex items-center justify-center", getColor(), sizeClasses[size])}>
      {score}/{maxScore}
    </div>
  );
}
