import type { PredictionError } from "@/types";
import { FAILURE_TYPE_LABELS } from "@/types";
import { formatPredictionOutcome, formatScore } from "@/lib/format";

export interface PredictionErrorsPanelProps {
  readonly latestErrors: readonly PredictionError[];
  readonly lessonsLearned: readonly string[];
  readonly recommendedAdjustments: readonly string[];
}

export function PredictionErrorsPanel({
  latestErrors,
  lessonsLearned,
  recommendedAdjustments,
}: PredictionErrorsPanelProps) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
      {/* Errors list */}
      <div>
        <p style={{ fontSize: "0.625rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: "var(--gv-text-3)", marginBottom: "0.625rem" }}>
          Últimos errores · {latestErrors.length} registros
        </p>
        <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
          {latestErrors.map((error) => (
            <div key={error.id} className="gv-error-item">
              <div className="gv-error-item__header">
                <p className="gv-error-item__match">{error.matchLabel}</p>
                <span className="gv-badge gv-badge--avoid" style={{ fontSize: "0.5rem" }}>
                  {FAILURE_TYPE_LABELS[error.failureType]}
                </span>
              </div>
              <p className="gv-error-item__vs">
                Predicho: {formatPredictionOutcome(error.predictedOutcome)}{" "}
                {formatScore(error.predictedScore.home, error.predictedScore.away)}
                {" "}→ Real: {formatPredictionOutcome(error.actualOutcome)}{" "}
                {formatScore(error.actualScore.home, error.actualScore.away)}
              </p>
              <p className="gv-error-item__reason">{error.errorReason}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Lessons + adjustments */}
      <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
        <div>
          <p style={{ fontSize: "0.625rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: "var(--gv-text-3)", marginBottom: "0.625rem" }}>
            Lecciones aprendidas
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.375rem" }}>
            {lessonsLearned.map((lesson) => (
              <div key={lesson} className="gv-lesson-item">{lesson}</div>
            ))}
          </div>
        </div>

        <div>
          <p style={{ fontSize: "0.625rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: "var(--gv-text-3)", marginBottom: "0.625rem" }}>
            Ajustes recomendados
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.375rem" }}>
            {recommendedAdjustments.map((adj) => (
              <div key={adj} className="gv-adjustment-item">{adj}</div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
