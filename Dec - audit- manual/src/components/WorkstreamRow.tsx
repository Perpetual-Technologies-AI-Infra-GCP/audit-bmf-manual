import { useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { ScoreIndicator } from "./ScoreIndicator";
import type { WorkstreamData } from "@/lib/mock-data";
import { cn } from "@/lib/utils";

function BulletText({ text }: { text: string | undefined | null }) {
  if (!text) return null;
  const lines = text.split('\n').filter((l) => l.trim() !== '');
  const bullets = lines.filter((l) => l.trim().startsWith('•') || l.trim().startsWith('- '));
  const prose = lines.filter((l) => !l.trim().startsWith('•') && !l.trim().startsWith('- '));

  return (
    <div className="space-y-1">
      {prose.map((line, i) => (
        <p key={i} className="text-sm text-muted-foreground">{line.trim()}</p>
      ))}
      {bullets.length > 0 && (
        <ul className="space-y-0.5">
          {bullets.map((line, i) => (
            <li key={i} className="text-sm text-muted-foreground flex gap-2">
              <span className="shrink-0 text-primary">•</span>
              <span>{line.trim().replace(/^[•\-]\s*/, '')}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

interface WorkstreamRowProps {
  data: WorkstreamData;
}

export function WorkstreamRow({ data }: WorkstreamRowProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <>
      <tr
        className="border-b cursor-pointer hover:bg-secondary/50 transition-colors"
        onClick={() => setExpanded(!expanded)}
      >
        <td className="p-3 text-sm text-muted-foreground w-10">{data.id}</td>
        <td className="p-3 text-sm font-medium">{data.domain}</td>
        <td className="p-3 text-sm text-muted-foreground">{data.criterion}</td>
        <td className="p-3">
          <ScoreIndicator score={data.score} maxScore={data.maxScore} size="sm" />
        </td>
        <td className="p-3 text-sm max-w-[200px]">
          <p className="truncate">{data.currentState}</p>
        </td>
        <td className="p-3 text-sm max-w-[200px]">
          <p className="truncate">{data.targetState}</p>
        </td>
        <td className="p-3 text-sm max-w-[180px]">
          <p className="truncate">{data.finding}</p>
        </td>
        <td className="p-3 w-8">
          {expanded ? <ChevronDown className="w-4 h-4 text-muted-foreground" /> : <ChevronRight className="w-4 h-4 text-muted-foreground" />}
        </td>
      </tr>
      {expanded && (
        <tr>
          <td colSpan={8} className="bg-secondary/30 p-0">
            <div className="p-6 space-y-4">
              <div>
                <h4 className="text-sm font-semibold mb-1">Detalle del hallazgo</h4>
                <BulletText text={data.findingDetail} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <h4 className="text-sm font-semibold mb-1">Evidencia</h4>
                  <BulletText text={data.evidence} />
                </div>
                <div>
                  <h4 className="text-sm font-semibold mb-1">Recomendación</h4>
                  <BulletText text={data.recommendation} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className={cn("border rounded-lg p-3")}>
                  <p className="text-xs text-muted-foreground mb-1 font-medium">Estado Actual (From)</p>
                  <p className="text-sm">{data.currentState}</p>
                </div>
                <div className="border rounded-lg p-3 border-primary/30 bg-primary/5">
                  <p className="text-xs text-primary mb-1 font-medium">Estado Objetivo (To)</p>
                  <p className="text-sm">{data.targetState}</p>
                </div>
              </div>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}
