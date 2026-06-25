import type { MatchAnalysisWithMatch } from "@/types";
import { formatPredictionOutcome, formatProbability, formatScore } from "@/lib/format";
import { ConfidenceBadge } from "./ConfidenceBadge";
import { ValuePickCard } from "./ValuePickCard";

interface AnalysisPanelProps {
  analysis: MatchAnalysisWithMatch;
}

export function AnalysisPanel({ analysis }: AnalysisPanelProps) {
  const { match, homeTeam, awayTeam } = analysis.match;

  return (
    <div className="gv-analysis">
      {/* Header */}
      <div className="gv-analysis__header">
        <div>
          <p className="gv-analysis__eyebrow">Análisis destacado</p>
          <h2 className="gv-analysis__title">
            {homeTeam.flagEmoji} {homeTeam.name} vs {awayTeam.name} {awayTeam.flagEmoji}
          </h2>
          <p style={{ marginTop: "0.375rem", fontSize: "0.8125rem", color: "var(--gv-text-2)", lineHeight: 1.55 }}>
            {analysis.shortExplanation}
          </p>
        </div>
        <ConfidenceBadge level={analysis.confidenceLevel} score={analysis.confidence} />
      </div>

      <div className="gv-analysis__body">
        {/* Stat boxes */}
        <div className="gv-analysis__stats">
          <StatBox label="Resultado proyectado" value={formatPredictionOutcome(analysis.predictedOutcome)} />
          <StatBox label="Marcador" value={formatScore(analysis.predictedScore.home, analysis.predictedScore.away)} mono />
          <StatBox label="Modelo" value={analysis.modelVersion} mono />
        </div>

        {/* Probability bars */}
        <div>
          <p style={{ fontSize: "0.625rem", textTransform: "uppercase", letterSpacing: "0.1em", color: "var(--gv-text-3)", marginBottom: "0.5rem", fontWeight: 700 }}>
            Probabilidades estimadas
          </p>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "0.75rem" }}>
            <ProbBar label="Local" value={analysis.estimatedProbability.homeWin} />
            <ProbBar label="Empate" value={analysis.estimatedProbability.draw} />
            <ProbBar label="Visitante" value={analysis.estimatedProbability.awayWin} />
          </div>
        </div>

        {/* Pick cards */}
        <div>
          <p style={{ fontSize: "0.625rem", textTransform: "uppercase", letterSpacing: "0.1em", color: "var(--gv-text-3)", marginBottom: "0.5rem", fontWeight: 700 }}>
            Picks recomendados
          </p>
          <div className="gv-analysis__picks">
            <ValuePickCard title="Conservador" pick={analysis.conservativePick} tone="safe" />
            <ValuePickCard title="Valor" pick={analysis.valuePick} tone="value" />
            <ValuePickCard title="Agresivo" pick={analysis.aggressivePick} tone="risk" />
          </div>
        </div>

        {/* Avoid */}
        {analysis.picksToAvoid.length > 0 && (
          <div>
            <p style={{ fontSize: "0.625rem", textTransform: "uppercase", letterSpacing: "0.1em", color: "var(--gv-text-3)", marginBottom: "0.5rem", fontWeight: 700 }}>
              Picks a evitar
            </p>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.5rem" }}>
              {analysis.picksToAvoid.map((pick) => (
                <ValuePickCard
                  key={`${pick.market}-${pick.selection}`}
                  title="Evitar"
                  pick={pick}
                  tone="avoid"
                />
              ))}
            </div>
          </div>
        )}

        {/* Deep explanation */}
        <div>
          <p style={{ fontSize: "0.625rem", textTransform: "uppercase", letterSpacing: "0.1em", color: "var(--gv-text-3)", marginBottom: "0.5rem", fontWeight: 700 }}>
            Análisis profundo · Motor IA
          </p>
          <pre className="gv-analysis__deep">{analysis.deepExplanation}</pre>
        </div>

        <p style={{ fontSize: "0.625rem", color: "var(--gv-text-3)" }}>
          ID: {match.id} · Riesgo partido cerrado: {analysis.factors.tightMatchRisk}/10
        </p>
      </div>
    </div>
  );
}

function StatBox({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="gv-stat-box">
      <p className="gv-stat-box__label">{label}</p>
      <p className={`gv-stat-box__value ${mono ? "gv-mono" : ""}`}>{value}</p>
    </div>
  );
}

function ProbBar({ label, value }: { label: string; value: number }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.375rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.6875rem", color: "var(--gv-text-3)" }}>
        <span>{label}</span>
        <span className="gv-tabular">{formatProbability(value)}</span>
      </div>
      <div style={{ height: "4px", borderRadius: "9999px", background: "var(--gv-surface-3)", overflow: "hidden" }}>
        <div
          style={{
            height: "100%",
            width: `${value * 100}%`,
            borderRadius: "9999px",
            background: "linear-gradient(90deg, var(--gv-emerald), var(--gv-blue))",
          }}
        />
      </div>
    </div>
  );
}
