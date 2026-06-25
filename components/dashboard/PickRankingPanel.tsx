import type { PickCategory, RankedPick } from "@/types";
import { PICK_CATEGORY_LABELS, SCORE_FORMULA_EXPLANATION } from "@/types";
import { formatEdge, formatOdds, formatProbability, formatValueClassification } from "@/lib/format";

const CATEGORY_CLASS: Record<PickCategory, string> = {
  super_safe: "gv-badge--super_safe",
  conservative: "gv-badge--conservative",
  value: "gv-badge--value",
  aggressive: "gv-badge--aggressive",
  avoid: "gv-badge--avoid",
};

interface PickRankingPanelProps {
  readonly top: readonly RankedPick[];
  readonly ranked: readonly RankedPick[];
  readonly avoid: readonly RankedPick[];
}

export function PickRankingPanel({ top, ranked, avoid }: PickRankingPanelProps) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
      {/* Top 5 */}
      {top.length > 0 && (
        <div>
          <p style={{ fontSize: "0.6875rem", color: "var(--gv-text-3)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: "0.625rem" }}>
            Top {top.length} picks
          </p>
          <ol className="gv-ranking-table">
            {top.map((pick, i) => (
              <RankedPickRow key={pick.id} pick={pick} rank={i + 1} isTop />
            ))}
          </ol>
        </div>
      )}

      {/* Full ranking */}
      {ranked.length > top.length && (
        <div>
          <p style={{ fontSize: "0.6875rem", color: "var(--gv-text-3)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: "0.625rem" }}>
            Ranking completo · {ranked.length} picks
          </p>
          <p style={{ fontSize: "0.625rem", color: "var(--gv-text-3)", marginBottom: "0.625rem" }}>
            {SCORE_FORMULA_EXPLANATION}
          </p>
          <div className="gv-ranking-table" style={{ maxHeight: "22rem", overflowY: "auto" }}>
            {ranked.map((pick, i) => (
              <RankedPickRow key={pick.id} pick={pick} rank={i + 1} compact />
            ))}
          </div>
        </div>
      )}

      {/* Avoid */}
      {avoid.length > 0 && (
        <div>
          <p style={{ fontSize: "0.6875rem", color: "var(--gv-text-3)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: "0.625rem" }}>
            Picks a evitar · {avoid.length}
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.375rem" }}>
            {avoid.slice(0, 8).map((pick) => (
              <div key={pick.id} className="gv-avoid-item">
                <div>
                  <p className="gv-avoid-item__label">
                    {pick.matchLabel} · {pick.pickLabel}
                  </p>
                  <p className="gv-avoid-item__reason">{pick.primaryReason}</p>
                </div>
                <span className={`gv-badge ${CATEGORY_CLASS[pick.category]}`}>
                  {PICK_CATEGORY_LABELS[pick.category]}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function RankedPickRow({
  pick,
  rank,
  compact = false,
  isTop = false,
}: {
  pick: RankedPick;
  rank: number;
  compact?: boolean;
  isTop?: boolean;
}) {
  const scoreBreakdown = pick.scoreBreakdown;
  const parts = [
    { label: "Conf", value: scoreBreakdown.confidenceComponent, color: "#38bdf8" },
    { label: "Edge", value: scoreBreakdown.edgeComponent, color: "#34d399" },
    { label: "Riesgo", value: scoreBreakdown.lowRiskComponent, color: "#a78bfa" },
    { label: "Motiv.", value: scoreBreakdown.motivationComponent, color: "#fbbf24" },
  ];

  return (
    <li className="gv-ranked-pick">
      {/* rank */}
      <span className={`gv-rank-num ${isTop && rank <= 3 ? "gv-rank-num--top" : ""}`}>
        {rank}
      </span>

      {/* body */}
      <div className="gv-ranked-pick__body">
        <p className="gv-ranked-pick__label">{pick.pickLabel}</p>
        <p className="gv-ranked-pick__match">
          {pick.matchLabel} · Grupo {pick.group}
        </p>
        <div className="gv-ranked-pick__metrics">
          <Metric label="Cuota" value={formatOdds(pick.mockOdds)} />
          <Metric label="Edge" value={formatEdge(pick.edge)} isEdge edge={pick.edge} />
          <Metric label="Conf." value={`${Math.round(pick.confidence)}%`} />
          <Metric label="Riesgo" value={`${pick.risk}/100`} />
        </div>
        {!compact && (
          <>
            <p style={{ fontSize: "0.6875rem", color: "var(--gv-text-3)", marginTop: "0.375rem", lineHeight: 1.4 }}>
              {pick.primaryReason}
            </p>
            {/* score breakdown bar */}
            <div style={{ marginTop: "0.5rem" }}>
              <div style={{ display: "flex", height: "3px", gap: "1px", overflow: "hidden", borderRadius: "9999px" }}>
                {parts.map((p) => (
                  <div
                    key={p.label}
                    style={{ flex: p.value, background: p.color, borderRadius: "1px" }}
                    title={`${p.label}: ${p.value}`}
                  />
                ))}
              </div>
              <div style={{ display: "flex", gap: "0.75rem", marginTop: "0.25rem", flexWrap: "wrap" }}>
                {parts.map((p) => (
                  <span key={p.label} style={{ fontSize: "0.5625rem", color: "var(--gv-text-3)" }}>
                    {p.label}{" "}
                    <span style={{ color: p.color }}>{p.value.toFixed(1)}</span>
                  </span>
                ))}
                <span style={{ fontSize: "0.5625rem", color: "var(--gv-text-3)" }}>
                  · {formatProbability(pick.estimatedProbability)} · {formatValueClassification(pick.valueClassification)}
                </span>
              </div>
            </div>
          </>
        )}
      </div>

      {/* score + badge */}
      <div className="gv-ranked-pick__right">
        <span className={`gv-score-circle ${isTop && rank <= 3 ? "gv-score-circle--top" : ""}`}>
          {pick.finalScore}
        </span>
        <span className={`gv-badge ${CATEGORY_CLASS[pick.category]}`}>
          {PICK_CATEGORY_LABELS[pick.category]}
        </span>
      </div>
    </li>
  );
}

function Metric({
  label,
  value,
  isEdge = false,
  edge = 0,
}: {
  label: string;
  value: string;
  isEdge?: boolean;
  edge?: number;
}) {
  const valClass = isEdge
    ? edge > 0
      ? "gv-metric__val gv-metric__val--pos"
      : "gv-metric__val gv-metric__val--neg"
    : "gv-metric__val";

  return (
    <span className="gv-metric">
      {label}
      <span className={valClass}>{value}</span>
    </span>
  );
}
