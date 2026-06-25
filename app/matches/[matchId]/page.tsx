import Link from "next/link";
import { notFound } from "next/navigation";

import { getMatchDetail } from "@/lib/match-detail";
import { formatDateTime, formatPredictionOutcome, formatProbability, formatEdge, formatOdds } from "@/lib/format";
import { TACTICAL_PROFILE_LABELS } from "@/types";
import { IntelligenceExplanationPanel } from "@/components/intelligence/IntelligenceExplanationPanel";
import { TopBar } from "@/components/layout/TopBar";
import type { MatchAnalysisWithMatch } from "@/types";
import type { ValuedPick } from "@/types";

export default async function MatchDetailPage(props: {
  params: Promise<{ matchId: string }>;
}) {
  const { matchId } = await props.params;
  const data = getMatchDetail(matchId);

  if (!data) return <MatchNotFound matchId={matchId} />;

  const { analysis, explanation } = data;
  const { match: { homeTeam, awayTeam, match } } = analysis;
  const ctx = analysis.factors;

  return (
    <div style={{ display: "flex", flexDirection: "column", minHeight: "100%" }}>
      <TopBar matchCount={1} picksCount={3} />

      <div className="gv-page">
        {/* ── Back nav ── */}
        <Link href="/" className="gv-back-link">
          ← Volver al dashboard
        </Link>

        {/* ── Hero ── */}
        <section className="gv-match-hero">
          <div className="gv-match-hero__badges">
            <span className="gv-match-hero__badge gv-match-hero__badge--group">
              Grupo {match.group} · Jornada {match.matchday}
            </span>
            <StatusPill status={match.status} />
          </div>

          {/* Teams row */}
          <div className="gv-match-hero__teams">
            <div className="gv-match-hero__team">
              <span className="gv-match-hero__flag">{homeTeam.flagEmoji}</span>
              <div>
                <p className="gv-match-hero__name">{homeTeam.name}</p>
                <p className="gv-match-hero__rank">#{homeTeam.fifaRanking} FIFA</p>
              </div>
            </div>

            <div className="gv-match-hero__center">
              {match.score ? (
                <p className="gv-match-hero__score">
                  {match.score.home} <span className="gv-match-hero__dash">-</span> {match.score.away}
                </p>
              ) : (
                <p className="gv-match-hero__vs">vs</p>
              )}
              <p className="gv-match-hero__time">{formatDateTime(match.scheduledAt)}</p>
              <p className="gv-match-hero__venue">
                {match.venue.name}, {match.venue.city}
              </p>
            </div>

            <div className="gv-match-hero__team gv-match-hero__team--away">
              <span className="gv-match-hero__flag">{awayTeam.flagEmoji}</span>
              <div>
                <p className="gv-match-hero__name">{awayTeam.name}</p>
                <p className="gv-match-hero__rank">#{awayTeam.fifaRanking} FIFA</p>
              </div>
            </div>
          </div>
        </section>

        {/* ── Two-column: context ── */}
        <section>
          <SectionHeader title="Contexto del partido" />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
            <TeamContextCard
              team={homeTeam}
              factors={ctx.home}
              label="Local"
              tacticalProfile={ctx.homeTacticalProfile}
            />
            <TeamContextCard
              team={awayTeam}
              factors={ctx.away}
              label="Visitante"
              tacticalProfile={ctx.awayTacticalProfile}
            />
          </div>
        </section>

        {/* ── Risk indicators ── */}
        <section>
          <SectionHeader title="Indicadores de riesgo" />
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "0.75rem" }}>
            <RiskGauge label="Riesgo partido cerrado" value={ctx.tightMatchRisk} max={10} />
            <RiskGauge label="Riesgo bloque bajo" value={ctx.lowBlockRisk} max={10} />
            <RiskGauge label="Expectativa de goles" value={ctx.goalExpectation} max={5} unit="goles" />
          </div>
        </section>

        {/* ── AI Prediction ── */}
        <section>
          <SectionHeader title="Predicción IA" />
          <div className="gv-prediction-block">
            <div className="gv-prediction-block__outcome">
              <p className="gv-prediction-block__label">Resultado predicho</p>
              <p className="gv-prediction-block__value">
                {formatPredictionOutcome(analysis.predictedOutcome)}
                <span className="gv-prediction-block__score">
                  ({analysis.predictedScore.home}-{analysis.predictedScore.away})
                </span>
              </p>
              <p className="gv-prediction-block__short">{analysis.shortExplanation}</p>
            </div>

            <div className="gv-prediction-block__probs">
              <ProbBarFull label={`Local · ${homeTeam.name}`} value={analysis.estimatedProbability.homeWin} accent="emerald" />
              <ProbBarFull label="Empate" value={analysis.estimatedProbability.draw} accent="gold" />
              <ProbBarFull label={`Visitante · ${awayTeam.name}`} value={analysis.estimatedProbability.awayWin} accent="blue" />
            </div>

            <ConfidenceBlock score={analysis.confidence} level={analysis.confidenceLevel} />
          </div>
        </section>

        {/* ── Picks ── */}
        <section>
          <SectionHeader title="Recomendaciones de apuesta" />
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "0.875rem" }}>
            <FullPickCard title="Pick conservador" pick={analysis.conservativePick} tone="safe" />
            <FullPickCard title="Pick de valor" pick={analysis.valuePick} tone="value" />
            <FullPickCard title="Pick agresivo" pick={analysis.aggressivePick} tone="risk" />
          </div>

          {analysis.picksToAvoid.length > 0 && (
            <div className="gv-avoid-block">
              <p className="gv-avoid-block__label">Picks a evitar</p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
                {analysis.picksToAvoid.map((p, i) => (
                  <AvoidChip key={i} pick={p} />
                ))}
              </div>
            </div>
          )}
        </section>

        {/* ── Deep analysis ── */}
        <section>
          <SectionHeader title="Análisis profundo" />
          <div className="gv-deep-analysis">
            <p className="gv-deep-analysis__text">{analysis.deepExplanation}</p>
            {analysis.memoryAdjustments.length > 0 && (
              <div style={{ marginTop: "1rem" }}>
                <p className="gv-deep-analysis__memory-label">Ajustes aplicados por memoria IA</p>
                <ul className="gv-deep-analysis__memory-list">
                  {analysis.memoryAdjustments.map((adj, i) => (
                    <li key={i}>{adj}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>

        {/* ── Intelligence Core ── */}
        <section>
          <SectionHeader
            title="Intelligence Core"
            sub="Análisis IA · Motor de razonamiento"
          />
          <IntelligenceExplanationPanel explanation={explanation} />
        </section>
      </div>
    </div>
  );
}

// ── Sub-components ────────────────────────────────────────────────────────────

function SectionHeader({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="gv-section-header">
      <h2 className="gv-section-title">{title}</h2>
      {sub && <span className="gv-section-count">{sub}</span>}
    </div>
  );
}

function StatusPill({ status }: { status: string }) {
  const classes: Record<string, string> = {
    scheduled: "gv-pill gv-pill--blue",
    live:      "gv-pill gv-pill--green gv-pill--pulse",
    halftime:  "gv-pill gv-pill--gold",
    finished:  "gv-pill gv-pill--muted",
    postponed: "gv-pill gv-pill--red",
    cancelled: "gv-pill gv-pill--red",
  };
  const labels: Record<string, string> = {
    scheduled: "Programado",
    live:      "En vivo",
    halftime:  "Descanso",
    finished:  "Finalizado",
    postponed: "Aplazado",
    cancelled: "Cancelado",
  };
  return (
    <span className={classes[status] ?? "gv-pill gv-pill--muted"}>
      {status === "live" && <span className="gv-pill__dot" />}
      {labels[status] ?? status}
    </span>
  );
}

function TeamContextCard({
  team,
  factors,
  label,
  tacticalProfile,
}: {
  team: MatchAnalysisWithMatch["match"]["homeTeam"];
  factors: MatchAnalysisWithMatch["factors"]["home"];
  label: string;
  tacticalProfile: MatchAnalysisWithMatch["factors"]["homeTacticalProfile"];
}) {
  return (
    <div className="gv-ctx-card">
      <div className="gv-ctx-card__header">
        <span className="gv-ctx-card__flag">{team.flagEmoji}</span>
        <div>
          <p className="gv-ctx-card__name">{team.name}</p>
          <span className="gv-ctx-card__badge">{label}</span>
        </div>
      </div>

      <div className="gv-ctx-grid">
        <CtxStat label="Puntos (antes)" value={String(factors.groupPoints)} />
        <CtxStat label="Motivación" value={`${factors.motivation}/10`} highlight={factors.motivation >= 7} />
        <CtxStat label="Riesgo rotación" value={`${factors.rotationRisk}/10`} danger={factors.rotationRisk >= 6} />
        <CtxStat label="Forma reciente" value={`${factors.recentFormScore.toFixed(1)}/10`} highlight={factors.recentFormScore >= 6} />
        <CtxStat label="Goles a favor"   value={`${factors.goalsFor}/partido`} />
        <CtxStat label="Goles en contra" value={`${factors.goalsAgainst}/partido`} danger={factors.goalsAgainst >= 2} />
      </div>

      <div className="gv-ctx-flags">
        <FlagTag label="Necesita ganar" active={factors.needsWin} />
        <FlagTag label="Le sirve empate" active={factors.drawSufficient} />
      </div>

      <div className="gv-ctx-tactical">
        <span className="gv-ctx-tactical__label">Perfil táctico</span>
        <span className="gv-ctx-tactical__value">{TACTICAL_PROFILE_LABELS[tacticalProfile]}</span>
      </div>
    </div>
  );
}

function CtxStat({
  label,
  value,
  highlight,
  danger,
}: {
  label: string;
  value: string;
  highlight?: boolean;
  danger?: boolean;
}) {
  return (
    <div className="gv-ctx-stat">
      <p className="gv-ctx-stat__label">{label}</p>
      <p
        className="gv-ctx-stat__value"
        style={{
          color: danger ? "var(--gv-red)" : highlight ? "var(--gv-emerald)" : "var(--gv-text-1)",
        }}
      >
        {value}
      </p>
    </div>
  );
}

function FlagTag({ label, active }: { label: string; active: boolean }) {
  return (
    <span
      className="gv-ctx-flag"
      style={{
        background: active ? "rgba(52,211,153,0.1)" : "var(--gv-surface-3)",
        borderColor: active ? "rgba(52,211,153,0.3)" : "var(--gv-border)",
        color: active ? "var(--gv-emerald)" : "var(--gv-text-3)",
      }}
    >
      {active ? "✓" : "✗"} {label}
    </span>
  );
}

function RiskGauge({
  label,
  value,
  max,
  unit = "/10",
}: {
  label: string;
  value: number;
  max: number;
  unit?: string;
}) {
  const pct = (value / max) * 100;
  const color =
    pct >= 70 ? "var(--gv-red)"
    : pct >= 40 ? "var(--gv-gold)"
    : "var(--gv-emerald)";

  return (
    <div className="gv-risk-gauge">
      <p className="gv-risk-gauge__label">{label}</p>
      <p className="gv-risk-gauge__value" style={{ color }}>
        {value.toFixed(1)}<span className="gv-risk-gauge__unit">{unit}</span>
      </p>
      <div className="gv-risk-gauge__track">
        <div
          className="gv-risk-gauge__fill"
          style={{ width: `${pct}%`, background: color, boxShadow: `0 0 8px ${color}60` }}
        />
      </div>
    </div>
  );
}

function ProbBarFull({
  label,
  value,
  accent,
}: {
  label: string;
  value: number;
  accent: "emerald" | "blue" | "gold";
}) {
  const color = accent === "emerald" ? "var(--gv-emerald)" : accent === "blue" ? "var(--gv-blue)" : "var(--gv-gold)";
  const pct = Math.round(value * 100);
  return (
    <div className="gv-prob-full">
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.25rem" }}>
        <span className="gv-prob-full__label">{label}</span>
        <span className="gv-prob-full__val" style={{ color }}>{pct}%</span>
      </div>
      <div className="gv-prob-full__track">
        <div
          className="gv-prob-full__fill"
          style={{ width: `${pct}%`, background: color, boxShadow: `0 0 8px ${color}50` }}
        />
      </div>
    </div>
  );
}

function ConfidenceBlock({
  score,
  level,
}: {
  score: number;
  level: MatchAnalysisWithMatch["confidenceLevel"];
}) {
  const colors = {
    very_high: { c: "var(--gv-emerald)", label: "Muy alta" },
    high:      { c: "var(--gv-blue)",    label: "Alta" },
    medium:    { c: "var(--gv-gold)",    label: "Media" },
    low:       { c: "var(--gv-red)",     label: "Baja" },
  };
  const { c, label } = colors[level];
  return (
    <div className="gv-confidence-block">
      <p className="gv-confidence-block__label">Confianza del sistema</p>
      <p className="gv-confidence-block__score" style={{ color: c }}>{score}<span>/100</span></p>
      <p className="gv-confidence-block__level" style={{ color: c }}>{label}</p>
    </div>
  );
}

const PICK_TONE_STYLES = {
  safe:  { border: "rgba(52,211,153,0.25)",  bg: "rgba(52,211,153,0.04)",  accent: "var(--gv-emerald)" },
  value: { border: "rgba(56,189,248,0.25)",  bg: "rgba(56,189,248,0.04)",  accent: "var(--gv-blue)" },
  risk:  { border: "rgba(251,191,36,0.25)",  bg: "rgba(251,191,36,0.04)",  accent: "var(--gv-gold)" },
};

function FullPickCard({
  title,
  pick,
  tone,
}: {
  title: string;
  pick: ValuedPick;
  tone: keyof typeof PICK_TONE_STYLES;
}) {
  const s = PICK_TONE_STYLES[tone];
  const edgePos = pick.value.edge > 0;

  const classLabels: Record<string, string> = {
    no_bet:              "NO BET",
    low_value:           "Bajo valor",
    medium_value:        "Valor medio",
    high_value_high_risk:"Alto valor / Riesgo",
  };

  return (
    <div
      className="gv-full-pick"
      style={{ borderColor: s.border, background: s.bg }}
    >
      <p className="gv-full-pick__title" style={{ color: s.accent }}>{title}</p>
      <p className="gv-full-pick__label">{pick.label}</p>

      <div className="gv-full-pick__grid">
        <span className="gv-full-pick__key">Cuota</span>
        <span className="gv-full-pick__val">{formatOdds(pick.value.mockOdds)}</span>
        <span className="gv-full-pick__key">Cuota justa</span>
        <span className="gv-full-pick__val">{formatOdds(pick.value.fairOdds)}</span>
        <span className="gv-full-pick__key">Probabilidad</span>
        <span className="gv-full-pick__val">{formatProbability(pick.value.estimatedProbability)}</span>
        <span className="gv-full-pick__key">Edge</span>
        <span
          className="gv-full-pick__val"
          style={{ color: edgePos ? "var(--gv-emerald)" : "var(--gv-red)", fontWeight: 800 }}
        >
          {formatEdge(pick.value.edge)}
        </span>
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "0.625rem" }}>
        <span
          className="gv-full-pick__class"
          style={{
            color: s.accent,
            borderColor: s.border,
            background: `${s.accent}10`,
          }}
        >
          {classLabels[pick.value.classification] ?? pick.value.classification}
        </span>
      </div>

      <p className="gv-full-pick__rationale">{pick.rationale}</p>
    </div>
  );
}

function AvoidChip({ pick }: { pick: ValuedPick }) {
  return (
    <div className="gv-avoid-chip">
      <span className="gv-avoid-chip__x">✕</span>
      <span className="gv-avoid-chip__label">{pick.label}</span>
      <span className="gv-avoid-chip__odds">@{formatOdds(pick.value.mockOdds)}</span>
    </div>
  );
}

// ── Not found page ────────────────────────────────────────────────────────────

function MatchNotFound({ matchId }: { matchId: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", minHeight: "100%" }}>
      <TopBar />
      <div className="gv-not-found">
        <div className="gv-not-found__card">
          <p className="gv-not-found__icon">◆</p>
          <h1 className="gv-not-found__title">Partido no encontrado</h1>
          <p className="gv-not-found__sub">
            No existe ningún partido con ID <code className="gv-not-found__code">{matchId}</code>.
          </p>
          <Link href="/" className="gv-btn gv-btn--primary" style={{ marginTop: "1.5rem", display: "inline-block", textDecoration: "none" }}>
            ← Volver al dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
