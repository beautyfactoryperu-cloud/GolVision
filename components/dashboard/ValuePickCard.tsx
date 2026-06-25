import type { ValuedPick, ValueClassification } from "@/types";
import { VALUE_CLASSIFICATION_LABELS } from "@/types";
import { formatEdge, formatOdds, formatProbability, formatValueClassification } from "@/lib/format";

const TONE_CLASS: Record<string, string> = {
  safe: "gv-pick-card--safe",
  value: "gv-pick-card--value",
  risk: "gv-pick-card--risk",
  avoid: "gv-pick-card--avoid",
};

const CLASS_BADGE: Record<ValueClassification, string> = {
  no_bet: "gv-badge--no_bet",
  low_value: "gv-badge--low_value",
  medium_value: "gv-badge--medium_value",
  high_value_high_risk: "gv-badge--high_value_high_risk",
};

interface ValuePickCardProps {
  title: string;
  pick: ValuedPick;
  tone?: "safe" | "value" | "risk" | "avoid";
}

export function ValuePickCard({ title, pick, tone = "value" }: ValuePickCardProps) {
  const { value } = pick;
  const edgePos = value.edge > 0;

  return (
    <div className={`gv-pick-card ${TONE_CLASS[tone]}`}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.5rem", marginBottom: "0.375rem" }}>
        <p className="gv-pick-card__title">{title}</p>
        <span className={`gv-badge ${CLASS_BADGE[value.classification]}`}>
          {formatValueClassification(value.classification)}
        </span>
      </div>
      <p className="gv-pick-card__label">{pick.label}</p>
      <dl className="gv-pick-card__grid">
        <dt className="gv-pick-card__dt">Cuota</dt>
        <dd className="gv-pick-card__dd">{formatOdds(value.mockOdds)}</dd>
        <dt className="gv-pick-card__dt">Cuota justa</dt>
        <dd className="gv-pick-card__dd">{formatOdds(value.fairOdds)}</dd>
        <dt className="gv-pick-card__dt">Prob.</dt>
        <dd className="gv-pick-card__dd">{formatProbability(value.estimatedProbability)}</dd>
        <dt className="gv-pick-card__dt">Edge</dt>
        <dd className={`gv-pick-card__dd ${edgePos ? "gv-pick-card__edge--pos" : "gv-pick-card__edge--neg"}`}>
          {formatEdge(value.edge)}
        </dd>
      </dl>
      {tone !== "avoid" && (
        <p className="gv-pick-card__rationale">{pick.rationale}</p>
      )}
    </div>
  );
}

export function ValuePickInline({ title, pick }: { title: string; pick: ValuedPick }) {
  const { value } = pick;
  const edgePos = value.edge > 0;

  return (
    <div className="gv-pick-mini">
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <p className="gv-pick-mini__title">{title}</p>
        <span className={`gv-badge ${CLASS_BADGE[value.classification]}`} style={{ fontSize: "0.5rem" }}>
          {VALUE_CLASSIFICATION_LABELS[value.classification]}
        </span>
      </div>
      <p className="gv-pick-mini__label">{pick.label}</p>
      <p className={`gv-pick-mini__meta ${edgePos ? "gv-text-emerald" : "gv-text-red"}`}>
        @{formatOdds(value.mockOdds)} · edge {formatEdge(value.edge)}
      </p>
    </div>
  );
}
