import type { ConfidenceLevel } from "@/types";
import { formatConfidenceLevel } from "@/lib/format";

interface ConfidenceBadgeProps {
  level: ConfidenceLevel;
  score: number;
}

export function ConfidenceBadge({ level, score }: ConfidenceBadgeProps) {
  return (
    <span className={`gv-badge gv-badge--${level}`} style={{ whiteSpace: "nowrap", flexShrink: 0 }}>
      {formatConfidenceLevel(level)} · {Math.round(score)}%
    </span>
  );
}
