"use client";

import { useState } from "react";
import type { PredictionExplanation } from "@/src/intelligence/types";
import type {
  ExplainedVariable,
  BreakingScenario,
  TeamIntelligenceReport,
  MarketIntelligenceReport,
} from "@/src/intelligence/types";

// ── Tab definition ────────────────────────────────────────────────────────────

const TABS = [
  { id: "summary",   label: "Resumen",        icon: "◆" },
  { id: "variables", label: "Variables",       icon: "▲" },
  { id: "teams",     label: "Equipos",         icon: "◈" },
  { id: "market",    label: "Mercado",         icon: "⬡" },
  { id: "memory",    label: "Memoria IA",      icon: "⚠" },
  { id: "scenarios", label: "Riesgos",         icon: "▣" },
] as const;

type TabId = (typeof TABS)[number]["id"];

// ── Main component ────────────────────────────────────────────────────────────

interface Props {
  explanation: PredictionExplanation;
}

export function IntelligenceExplanationPanel({ explanation }: Props) {
  const [activeTab, setActiveTab] = useState<TabId>("summary");

  return (
    <div className="gv-intel-panel">
      {/* ── Header ── */}
      <div className="gv-intel-header">
        <div className="gv-intel-header__left">
          <span className="gv-intel-eyebrow">Intelligence Core · Motor IA</span>
          <h2 className="gv-intel-title">
            {explanation.recommendedPick}
          </h2>
          <p className="gv-intel-verdict">{explanation.finalVerdict}</p>
        </div>

        <div className="gv-intel-header__right">
          <ConfidenceOrb score={explanation.finalConfidence} level={explanation.confidenceLevel} />
        </div>
      </div>

      {/* ── Tab bar ── */}
      <div className="gv-intel-tabs">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`gv-intel-tab ${activeTab === tab.id ? "gv-intel-tab--active" : ""}`}
          >
            <span className="gv-intel-tab__icon">{tab.icon}</span>
            {tab.label}
          </button>
        ))}
      </div>

      {/* ── Tab content ── */}
      <div className="gv-intel-body">
        {activeTab === "summary"   && <SummaryTab explanation={explanation} />}
        {activeTab === "variables" && <VariablesTab explanation={explanation} />}
        {activeTab === "teams"     && <TeamsTab explanation={explanation} />}
        {activeTab === "market"    && <MarketTab explanation={explanation} />}
        {activeTab === "memory"    && <MemoryTab explanation={explanation} />}
        {activeTab === "scenarios" && <ScenariosTab explanation={explanation} />}
      </div>
    </div>
  );
}

// ── Confidence orb ────────────────────────────────────────────────────────────

function ConfidenceOrb({
  score,
  level,
}: {
  score: number;
  level: PredictionExplanation["confidenceLevel"];
}) {
  const colors = {
    very_high: { stroke: "#34d399", glow: "rgba(52,211,153,0.4)", label: "Muy alta" },
    high:      { stroke: "#38bdf8", glow: "rgba(56,189,248,0.4)", label: "Alta" },
    medium:    { stroke: "#fbbf24", glow: "rgba(251,191,36,0.4)",  label: "Media" },
    low:       { stroke: "#f87171", glow: "rgba(248,113,113,0.4)", label: "Baja" },
  };
  const c = colors[level];
  const r = 28;
  const circ = 2 * Math.PI * r;
  const dash = (score / 100) * circ;

  return (
    <div className="gv-orb">
      <svg width="80" height="80" viewBox="0 0 80 80">
        {/* track */}
        <circle cx="40" cy="40" r={r} fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="5" />
        {/* fill */}
        <circle
          cx="40" cy="40" r={r}
          fill="none"
          stroke={c.stroke}
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circ}`}
          transform="rotate(-90 40 40)"
          style={{ filter: `drop-shadow(0 0 6px ${c.glow})` }}
        />
        <text x="40" y="37" textAnchor="middle" fontSize="14" fontWeight="800" fill={c.stroke} fontFamily="inherit">
          {score}
        </text>
        <text x="40" y="51" textAnchor="middle" fontSize="7" fontWeight="600" fill="rgba(255,255,255,0.35)" fontFamily="inherit" letterSpacing="1">
          /100
        </text>
      </svg>
      <p className="gv-orb__label" style={{ color: c.stroke }}>{c.label}</p>
    </div>
  );
}

// ── Tab: Summary ──────────────────────────────────────────────────────────────

function SummaryTab({ explanation }: { explanation: PredictionExplanation }) {
  return (
    <div className="gv-intel-section-grid">
      {/* Executive summary */}
      <div className="gv-intel-block gv-intel-block--full">
        <p className="gv-intel-block__label">Resumen ejecutivo</p>
        <p className="gv-intel-prose">{explanation.executiveSummary}</p>
      </div>

      {/* Tactical */}
      <div className="gv-intel-block">
        <p className="gv-intel-block__label">Contexto táctico</p>
        <p className="gv-intel-prose">{explanation.tacticalContext}</p>
      </div>

      {/* Value */}
      <div className="gv-intel-block">
        <p className="gv-intel-block__label">Contexto de valor</p>
        <p className="gv-intel-prose">{explanation.valueContext}</p>
      </div>

      {/* Risk */}
      <div className="gv-intel-block gv-intel-block--full">
        <p className="gv-intel-block__label">Contexto de riesgo</p>
        <p className="gv-intel-prose">{explanation.riskContext}</p>
      </div>

      {/* Confidence breakdown row */}
      <div className="gv-intel-block gv-intel-block--full">
        <p className="gv-intel-block__label" style={{ marginBottom: "0.75rem" }}>
          Desglose de confianza
        </p>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.625rem" }}>
          <MiniScoreCard
            label={`${explanation.homeTeamIntelligence.teamName}`}
            score={explanation.homeTeamIntelligence.overallScore}
            color="emerald"
          />
          <MiniScoreCard
            label={`${explanation.awayTeamIntelligence.teamName}`}
            score={explanation.awayTeamIntelligence.overallScore}
            color="blue"
          />
          <MiniScoreCard
            label="Mercado"
            score={explanation.marketIntelligence.attractivenessScore}
            color="gold"
          />
          <MiniScoreCard
            label="Complejidad del partido"
            score={100 - explanation.matchIntelligence.complexityScore}
            color="violet"
            invertLabel
          />
        </div>
      </div>
    </div>
  );
}

function MiniScoreCard({
  label,
  score,
  color,
  invertLabel,
}: {
  label: string;
  score: number;
  color: "emerald" | "blue" | "gold" | "violet";
  invertLabel?: boolean;
}) {
  const colors = {
    emerald: "#34d399",
    blue:    "#38bdf8",
    gold:    "#fbbf24",
    violet:  "#a78bfa",
  };
  const c = colors[color];

  return (
    <div className="gv-mini-score">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
        <span className="gv-mini-score__label">{label}</span>
        <span className="gv-mini-score__val" style={{ color: c }}>
          {score}
          {invertLabel ? " ↑" : ""}
        </span>
      </div>
      <div className="gv-mini-score__bar">
        <div
          className="gv-mini-score__fill"
          style={{ width: `${score}%`, background: c, boxShadow: `0 0 8px ${c}60` }}
        />
      </div>
    </div>
  );
}

// ── Tab: Variables ────────────────────────────────────────────────────────────

function VariablesTab({ explanation }: { explanation: PredictionExplanation }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
      {/* Top 10 */}
      <div>
        <p className="gv-intel-block__label" style={{ marginBottom: "0.625rem" }}>
          Top 10 variables más determinantes
        </p>
        <div style={{ display: "flex", flexDirection: "column", gap: "0.375rem" }}>
          {explanation.top10Variables.map((v) => (
            <VariableRow key={v.id} variable={v} rank={v.rank} showRank />
          ))}
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
        {/* Builders */}
        <div>
          <p className="gv-intel-block__label" style={{ marginBottom: "0.625rem", color: "var(--gv-emerald)" }}>
            ↑ Elevan la confianza
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.375rem" }}>
            {explanation.confidenceBuilders.length === 0 ? (
              <p className="gv-intel-empty">Sin señales positivas destacadas.</p>
            ) : (
              explanation.confidenceBuilders.map((v) => (
                <VariableRow key={v.id} variable={v} accent="positive" />
              ))
            )}
          </div>
        </div>

        {/* Reducers */}
        <div>
          <p className="gv-intel-block__label" style={{ marginBottom: "0.625rem", color: "var(--gv-red)" }}>
            ↓ Reducen la confianza
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.375rem" }}>
            {explanation.confidenceReducers.length === 0 ? (
              <p className="gv-intel-empty">Sin señales de riesgo destacadas.</p>
            ) : (
              explanation.confidenceReducers.map((v) => (
                <VariableRow key={v.id} variable={v} accent="negative" />
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function VariableRow({
  variable,
  rank,
  showRank = false,
  accent,
}: {
  variable: ExplainedVariable;
  rank?: number;
  showRank?: boolean;
  accent?: "positive" | "negative";
}) {
  const signalColor =
    variable.signal === "positive" ? "var(--gv-emerald)"
    : variable.signal === "negative" ? "var(--gv-red)"
    : "var(--gv-text-3)";

  const accentBg =
    accent === "positive" ? "rgba(52,211,153,0.05)"
    : accent === "negative" ? "rgba(248,113,113,0.05)"
    : "var(--gv-surface-2)";

  const accentBorder =
    accent === "positive" ? "rgba(52,211,153,0.2)"
    : accent === "negative" ? "rgba(248,113,113,0.2)"
    : "var(--gv-border)";

  const barMax = 20; // max contribution for bar scaling
  const barW = Math.min(100, (variable.contribution / barMax) * 100);

  return (
    <div
      className="gv-var-row"
      style={{ background: accentBg, borderColor: accentBorder }}
    >
      <div style={{ display: "flex", alignItems: "flex-start", gap: "0.5rem" }}>
        {showRank && (
          <span className="gv-var-row__rank">{rank}</span>
        )}
        {!showRank && (
          <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: signalColor, flexShrink: 0, marginTop: "0.25rem", boxShadow: `0 0 4px ${signalColor}` }} />
        )}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: "0.5rem" }}>
            <span className="gv-var-row__label">{variable.label}</span>
            <span className="gv-var-row__source">{variable.moduleSource}</span>
          </div>
          <p className="gv-var-row__desc">{variable.description}</p>
          {/* contribution bar */}
          <div className="gv-var-row__bar-track">
            <div
              className="gv-var-row__bar-fill"
              style={{ width: `${barW}%`, background: signalColor, opacity: 0.7 }}
            />
          </div>
        </div>
        <span className="gv-var-row__contrib" style={{ color: signalColor }}>
          {variable.contribution.toFixed(1)}
        </span>
      </div>
    </div>
  );
}

// ── Tab: Teams ────────────────────────────────────────────────────────────────

function TeamsTab({ explanation }: { explanation: PredictionExplanation }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
      <TeamColumn report={explanation.homeTeamIntelligence} label="Local" />
      <TeamColumn report={explanation.awayTeamIntelligence} label="Visitante" />
    </div>
  );
}

function TeamColumn({ report, label }: { report: TeamIntelligenceReport; label: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
      {/* Header */}
      <div className="gv-team-col-header">
        <span className="gv-team-col-header__badge">{label}</span>
        <h3 className="gv-team-col-header__name">{report.teamName}</h3>
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginTop: "0.375rem" }}>
          <span className="gv-intel-block__label">Score global</span>
          <span style={{ fontSize: "1.125rem", fontWeight: 800, color: scoreColor(report.overallScore), fontVariantNumeric: "tabular-nums" }}>
            {report.overallScore}/100
          </span>
        </div>
        <p className="gv-intel-prose" style={{ marginTop: "0.5rem" }}>{report.narrative}</p>
      </div>

      {/* Nine dimensions */}
      {report.variables.map((v) => (
        <DimensionBar key={v.id} label={v.label} value={v.normalised} signal={v.signal} desc={v.description} />
      ))}
    </div>
  );
}

function DimensionBar({
  label,
  value,
  signal,
  desc,
}: {
  label: string;
  value: number;
  signal: "positive" | "negative" | "neutral";
  desc: string;
}) {
  const color =
    signal === "positive" ? "var(--gv-emerald)"
    : signal === "negative" ? "var(--gv-red)"
    : "var(--gv-blue)";

  return (
    <div className="gv-dim-bar">
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.25rem" }}>
        <span className="gv-dim-bar__label">{label}</span>
        <span className="gv-dim-bar__val" style={{ color }}>{value}</span>
      </div>
      <div className="gv-dim-bar__track">
        <div
          className="gv-dim-bar__fill"
          style={{ width: `${value}%`, background: color, boxShadow: `0 0 6px ${color}50` }}
        />
      </div>
      <p className="gv-dim-bar__desc">{desc}</p>
    </div>
  );
}

function scoreColor(s: number): string {
  if (s >= 70) return "var(--gv-emerald)";
  if (s >= 50) return "var(--gv-blue)";
  if (s >= 35) return "var(--gv-gold)";
  return "var(--gv-red)";
}

// ── Tab: Market ───────────────────────────────────────────────────────────────

function MarketTab({ explanation }: { explanation: PredictionExplanation }) {
  const mkt = explanation.marketIntelligence;
  const edgePos = mkt.edge > 0;

  const classColors: Record<MarketIntelligenceReport["classification"], string> = {
    no_bet:              "var(--gv-red)",
    low_value:           "var(--gv-text-2)",
    medium_value:        "var(--gv-emerald)",
    high_value_high_risk:"var(--gv-gold)",
  };
  const classLabels: Record<MarketIntelligenceReport["classification"], string> = {
    no_bet:              "SIN VALOR — NO apostar",
    low_value:           "BAJO VALOR",
    medium_value:        "VALOR MEDIO — Recomendado",
    high_value_high_risk:"ALTO VALOR / ALTO RIESGO",
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
      {/* Classification banner */}
      <div
        className="gv-market-banner"
        style={{ borderColor: classColors[mkt.classification], background: `${classColors[mkt.classification]}10` }}
      >
        <span className="gv-market-banner__label" style={{ color: classColors[mkt.classification] }}>
          {classLabels[mkt.classification]}
        </span>
        <span className="gv-market-banner__market">{mkt.marketLabel}</span>
      </div>

      {/* Key numbers */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "0.625rem" }}>
        <MarketStat label="Cuota ofertada" value={mkt.bookmakerOdds.toFixed(2)} unit="x" />
        <MarketStat label="Cuota justa" value={mkt.fairOdds.toFixed(2)} unit="x" />
        <MarketStat
          label="Edge"
          value={(mkt.edge * 100).toFixed(2)}
          unit="%"
          accent={edgePos ? "emerald" : "red"}
        />
        <MarketStat
          label="Atractivo"
          value={String(mkt.attractivenessScore)}
          unit="/100"
          accent={mkt.attractivenessScore >= 60 ? "emerald" : "gold"}
        />
      </div>

      {/* Probability comparison */}
      <div className="gv-intel-block">
        <p className="gv-intel-block__label" style={{ marginBottom: "0.625rem" }}>Probabilidades</p>
        <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
          <ProbRow label="Estimada (motor IA)" value={mkt.estimatedProbability} color="var(--gv-emerald)" />
          <ProbRow label="Implícita (cuota)"   value={mkt.impliedProbability}   color="var(--gv-blue)" />
        </div>
      </div>

      {/* Five dimensions */}
      <div>
        <p className="gv-intel-block__label" style={{ marginBottom: "0.625rem" }}>Análisis de dimensiones</p>
        <div style={{ display: "flex", flexDirection: "column", gap: "0.375rem" }}>
          {mkt.variables.map((v) => (
            <DimensionBar key={v.id} label={v.label} value={v.normalised} signal={v.signal} desc={v.description} />
          ))}
        </div>
      </div>

      {/* Narrative */}
      <div className="gv-intel-block">
        <p className="gv-intel-block__label" style={{ marginBottom: "0.375rem" }}>Análisis completo</p>
        <p className="gv-intel-prose">{mkt.narrative}</p>
      </div>
    </div>
  );
}

function MarketStat({ label, value, unit, accent }: { label: string; value: string; unit: string; accent?: "emerald" | "blue" | "gold" | "red" }) {
  const c = accent === "emerald" ? "var(--gv-emerald)" : accent === "blue" ? "var(--gv-blue)" : accent === "gold" ? "var(--gv-gold)" : accent === "red" ? "var(--gv-red)" : "var(--gv-text-1)";
  return (
    <div className="gv-market-stat">
      <p className="gv-market-stat__label">{label}</p>
      <p className="gv-market-stat__val" style={{ color: c }}>
        {value}<span className="gv-market-stat__unit">{unit}</span>
      </p>
    </div>
  );
}

function ProbRow({ label, value, color }: { label: string; value: number; color: string }) {
  const pct = Math.round(value * 100);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.25rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.6875rem" }}>
        <span style={{ color: "var(--gv-text-3)" }}>{label}</span>
        <span style={{ color, fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>{pct}%</span>
      </div>
      <div style={{ height: "3px", borderRadius: "9999px", background: "var(--gv-surface-3)", overflow: "hidden" }}>
        <div style={{ height: "100%", width: `${pct}%`, background: color, borderRadius: "9999px" }} />
      </div>
    </div>
  );
}

// ── Tab: Memory ───────────────────────────────────────────────────────────────

function MemoryTab({ explanation }: { explanation: PredictionExplanation }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      {explanation.historicalErrorsConsidered.length === 0 ? (
        <div className="gv-intel-empty-state">
          <p style={{ color: "var(--gv-emerald)", marginBottom: "0.5rem" }}>✓</p>
          <p className="gv-intel-prose">Sin errores históricos directamente aplicables a este análisis.</p>
          <p className="gv-intel-prose" style={{ marginTop: "0.375rem", color: "var(--gv-text-3)" }}>
            El sistema no ha registrado fallos similares en partidos anteriores.
          </p>
        </div>
      ) : (
        explanation.historicalErrorsConsidered.map((e, i) => (
          <div key={i} className="gv-memory-card">
            <div className="gv-memory-card__header">
              <span className="gv-memory-card__badge">Error #{i + 1}</span>
              <span className="gv-memory-card__match">{e.matchLabel}</span>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.625rem", marginTop: "0.625rem" }}>
              <div>
                <p className="gv-intel-block__label" style={{ color: "var(--gv-red)", marginBottom: "0.25rem" }}>Lección aprendida</p>
                <p className="gv-intel-prose">{e.lesson}</p>
              </div>
              <div>
                <p className="gv-intel-block__label" style={{ color: "var(--gv-blue)", marginBottom: "0.25rem" }}>Ajuste aplicado</p>
                <p className="gv-intel-prose">{e.adjustment}</p>
              </div>
            </div>
          </div>
        ))
      )}
    </div>
  );
}

// ── Tab: Scenarios ────────────────────────────────────────────────────────────

function ScenariosTab({ explanation }: { explanation: PredictionExplanation }) {
  const impactColors = {
    low:      { bg: "rgba(56,189,248,0.06)",   border: "rgba(56,189,248,0.2)",   text: "var(--gv-blue)",   label: "BAJO" },
    medium:   { bg: "rgba(251,191,36,0.06)",    border: "rgba(251,191,36,0.2)",   text: "var(--gv-gold)",   label: "MEDIO" },
    high:     { bg: "rgba(248,113,113,0.06)",   border: "rgba(248,113,113,0.2)",  text: "var(--gv-red)",    label: "ALTO" },
    critical: { bg: "rgba(248,113,113,0.12)",   border: "rgba(248,113,113,0.4)",  text: "var(--gv-red)",    label: "CRÍTICO" },
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
      {explanation.breakingScenarios.length === 0 ? (
        <div className="gv-intel-empty-state">
          <p style={{ color: "var(--gv-emerald)" }}>✓ Sin escenarios de riesgo crítico identificados.</p>
        </div>
      ) : (
        explanation.breakingScenarios.map((s) => (
          <ScenarioCard key={s.id} scenario={s} colors={impactColors[s.impact]} />
        ))
      )}
    </div>
  );
}

function ScenarioCard({
  scenario,
  colors,
}: {
  scenario: BreakingScenario;
  colors: { bg: string; border: string; text: string; label: string };
}) {
  return (
    <div
      className="gv-scenario-card"
      style={{ background: colors.bg, borderColor: colors.border }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.375rem" }}>
        <span
          className="gv-scenario-card__impact"
          style={{ color: colors.text, borderColor: colors.border, background: `${colors.text}15` }}
        >
          {colors.label}
        </span>
        <span className="gv-scenario-card__trigger">{scenario.trigger}</span>
      </div>
      <p className="gv-intel-prose">{scenario.description}</p>
      <p className="gv-scenario-card__pick">Pick afectado: {scenario.affectedPick}</p>
    </div>
  );
}
