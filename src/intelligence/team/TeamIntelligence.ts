/**
 * ─────────────────────────────────────────────────────────────────────────────
 * Golvisión · Intelligence Core — Team Intelligence Module
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * Analyses a team across nine independent dimensions and produces a fully
 * scored, narrated report that can be consumed by the Explanation Engine
 * or displayed directly in the dashboard.
 *
 * All dimensions are computed from the existing engine's `TeamEvalFactors`
 * plus the raw `Team` record — no new data sources required.
 *
 * Dimension weights are injected so future agents can override them.
 * ─────────────────────────────────────────────────────────────────────────────
 */

import type { Team } from "@/types";
import type { TeamEvalFactors } from "@/types";
import type { TacticalProfile } from "@/types";
import type {
  TeamIntelligenceReport,
  WeightedVariable,
  IntelligenceWeights,
} from "../types";
import { score100, weight, DEFAULT_WEIGHTS } from "../types";

// ── Internal helpers ──────────────────────────────────────────────────────────

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/** Linear mapping from [inMin, inMax] → [0, 100]. */
function linearNorm(value: number, inMin: number, inMax: number): number {
  if (inMax === inMin) return 50;
  return clamp(((value - inMin) / (inMax - inMin)) * 100, 0, 100);
}

function makeVar(
  id: string,
  label: string,
  rawValue: number,
  unit: string,
  normalised: number,
  w: number,
  signal: "positive" | "negative" | "neutral",
  description: string,
): WeightedVariable {
  const normScore = score100(normalised);
  return {
    id,
    label,
    rawValue,
    unit,
    normalised: normScore,
    weight: weight(w),
    contribution: normScore * w,
    signal,
    description,
  };
}

// ── Form analysis ─────────────────────────────────────────────────────────────

function formSignal(form: readonly ("W" | "D" | "L")[]): number {
  // Last 5 results, most recent first — exponential decay
  const weights = [0.35, 0.25, 0.20, 0.12, 0.08];
  const points: number[] = form.slice(0, 5).map((r) => (r === "W" ? 3 : r === "D" ? 1 : 0));
  const maxPossible = weights.reduce((s, w, i) => s + w * (i < points.length ? 3 : 0), 0);
  const achieved = points.reduce<number>((s, p, i) => s + (weights[i] ?? 0) * p, 0);
  return maxPossible > 0 ? achieved / maxPossible : 0;
}

function formLabel(form: readonly ("W" | "D" | "L")[]): string {
  return form.slice(0, 5).join("-") || "Sin datos";
}

// ── Stability: variance in form (low variance = high stability) ───────────────

function stabilityScore(form: readonly ("W" | "D" | "L")[]): number {
  const pts: number[] = form.slice(0, 5).map((r) => (r === "W" ? 3 : r === "D" ? 1 : 0));
  if (pts.length < 2) return 50;
  const mean = pts.reduce<number>((a, b) => a + b, 0) / pts.length;
  const variance = pts.reduce<number>((s, p) => s + (p - mean) ** 2, 0) / pts.length;
  return clamp(100 - variance * 12, 0, 100);
}

// ── Consistency: form + ranking alignment ─────────────────────────────────────

function consistencyScore(team: Team, factors: TeamEvalFactors): number {
  const rankFactor = linearNorm(Math.max(0, 80 - team.fifaRanking), 0, 80);
  const formFactor = formSignal(team.form) * 100;
  const alignmentBonus =
    Math.abs(factors.offensiveStrength - factors.defensiveStrength) < 3 ? 10 : 0;
  return clamp((rankFactor * 0.4 + formFactor * 0.5 + alignmentBonus) * 0.95, 0, 100);
}

// ── Match pressure ────────────────────────────────────────────────────────────

function matchPressureScore(factors: TeamEvalFactors): number {
  // High pressure = needs win + low points + high motivation
  let pressure = 40;
  if (factors.needsWin) pressure += 30;
  if (!factors.drawSufficient) pressure += 15;
  pressure += factors.motivation * 1.5;
  return clamp(pressure, 0, 100);
}

// ── Fatigue proxy ─────────────────────────────────────────────────────────────
// Without real schedule data we infer fatigue from rotation risk and squad depth.

function fatigueScore(factors: TeamEvalFactors, team: Team): number {
  // Higher rotation risk → more likely fatigued
  const rotationProxy = factors.rotationRisk * 8;
  // Top clubs often have more games → more fatigue
  const clubFatigue = team.fifaRanking <= 15 ? 15 : 5;
  return clamp(rotationProxy + clubFatigue, 0, 100);
}

// ── Tactical profile narrative ────────────────────────────────────────────────

const TACTICAL_LABELS: Record<TacticalProfile, string> = {
  possession_attack: "posesión y presión ofensiva",
  counter_attack:    "contraataque rápido",
  low_block:         "bloque bajo y defensa compacta",
  high_press:        "presión alta y robo en campo rival",
  balanced:          "juego equilibrado",
  direct:            "juego directo y balones en largo",
};

// ── Main export ───────────────────────────────────────────────────────────────

export interface TeamIntelligenceInput {
  readonly team: Team;
  readonly factors: TeamEvalFactors;
  readonly tacticalProfile: TacticalProfile;
  readonly weights?: IntelligenceWeights["team"];
}

/**
 * Produces a full `TeamIntelligenceReport` with nine scored dimensions,
 * an overall power score, and a professional narrative paragraph.
 */
export function analyseTeam(input: TeamIntelligenceInput): TeamIntelligenceReport {
  const { team, factors, tacticalProfile } = input;
  const w = input.weights ?? DEFAULT_WEIGHTS.team;

  // ── 1. Offensive strength ──────────────────────────────────────────────────
  const offNorm = linearNorm(factors.offensiveStrength, 1, 10) * 0.6 +
                  linearNorm(factors.goalsFor, 0, 3) * 0.4;
  const offSignal: WeightedVariable["signal"] = factors.offensiveStrength >= 6 ? "positive" : factors.offensiveStrength <= 3 ? "negative" : "neutral";
  const offVar = makeVar(
    "offensive_strength",
    "Fuerza ofensiva",
    factors.offensiveStrength,
    "/10",
    offNorm,
    w.offensiveStrength,
    offSignal,
    factors.offensiveStrength >= 7
      ? `Ataque de élite. Promedia ${factors.goalsFor.toFixed(1)} goles por partido con índice ofensivo ${factors.offensiveStrength}/10.`
      : factors.offensiveStrength >= 5
        ? `Ataque funcional. ${factors.goalsFor.toFixed(1)} goles por partido, suficiente para presionar.`
        : `Ataque limitado. Solo ${factors.goalsFor.toFixed(1)} goles por partido; el equipo dependerá de la eficacia.`,
  );

  // ── 2. Defensive strength ──────────────────────────────────────────────────
  const defNorm = linearNorm(factors.defensiveStrength, 1, 10) * 0.6 +
                  linearNorm(Math.max(0, 3 - factors.goalsAgainst), 0, 3) * 0.4;
  const defSignal: WeightedVariable["signal"] = factors.defensiveStrength >= 6 ? "positive" : factors.defensiveStrength <= 3 ? "negative" : "neutral";
  const defVar = makeVar(
    "defensive_strength",
    "Solidez defensiva",
    factors.defensiveStrength,
    "/10",
    defNorm,
    w.defensiveStrength,
    defSignal,
    factors.defensiveStrength >= 7
      ? `Defensa muy sólida. Solo ${factors.goalsAgainst.toFixed(1)} goles encajados por partido; índice defensivo ${factors.defensiveStrength}/10.`
      : factors.defensiveStrength >= 5
        ? `Defensa competente. ${factors.goalsAgainst.toFixed(1)} goles recibidos por partido.`
        : `Defensa frágil. ${factors.goalsAgainst.toFixed(1)} goles encajados por partido; vulnerabilidad clara.`,
  );

  // ── 3. Recent form ─────────────────────────────────────────────────────────
  const formRaw = formSignal(team.form);
  const formNorm = formRaw * 100;
  const formSig: WeightedVariable["signal"] = formRaw >= 0.65 ? "positive" : formRaw <= 0.35 ? "negative" : "neutral";
  const formVar = makeVar(
    "recent_form",
    "Forma reciente",
    Math.round(factors.recentFormScore),
    "pts",
    formNorm,
    w.recentForm,
    formSig,
    `Últimos resultados: ${formLabel(team.form)}. ` +
      (formRaw >= 0.65
        ? "Momento excepcional; el equipo llega en racha ganadora."
        : formRaw >= 0.40
          ? "Forma irregular pero suficiente para competir."
          : "Racha negativa reciente; el equipo llega sin momentum."),
  );

  // ── 4. Stability (variance in results) ────────────────────────────────────
  const stabRaw = stabilityScore(team.form);
  const stabSig: WeightedVariable["signal"] = stabRaw >= 65 ? "positive" : stabRaw <= 35 ? "negative" : "neutral";
  const stabVar = makeVar(
    "stability",
    "Estabilidad de resultados",
    Math.round(stabRaw),
    "%",
    stabRaw,
    w.stability,
    stabSig,
    stabRaw >= 65
      ? "El equipo ofrece resultados predecibles; baja varianza en sus últimos partidos."
      : stabRaw <= 35
        ? "Alta varianza en resultados recientes; equipo impredecible y de alto riesgo."
        : "Estabilidad moderada; puede sorprender en cualquier dirección.",
  );

  // ── 5. Consistency (form + ranking alignment) ──────────────────────────────
  const consRaw = consistencyScore(team, factors);
  const consSig: WeightedVariable["signal"] = consRaw >= 60 ? "positive" : consRaw <= 35 ? "negative" : "neutral";
  const consVar = makeVar(
    "consistency",
    "Consistencia general",
    team.fifaRanking,
    "FIFA #",
    consRaw,
    w.consistency,
    consSig,
    team.fifaRanking <= 20
      ? `Selección de élite (FIFA #${team.fifaRanking}). Rendimiento consistente con su ranking histórico.`
      : team.fifaRanking <= 50
        ? `Selección de nivel medio-alto (FIFA #${team.fifaRanking}). Consistente dentro de su rango.`
        : `Selección de menor rango (FIFA #${team.fifaRanking}). Puede sufrir en partidos de alta exigencia.`,
  );

  // ── 6. Match pressure ──────────────────────────────────────────────────────
  const pressRaw = matchPressureScore(factors);
  // High pressure is complex: it boosts performance short-term but increases risk
  const pressSig: WeightedVariable["signal"] = factors.needsWin ? "positive" : "neutral";
  const pressVar = makeVar(
    "match_pressure",
    "Presión del partido",
    Math.round(pressRaw),
    "%",
    pressRaw,
    w.matchPressure,
    pressSig,
    factors.needsWin
      ? `El equipo NECESITA ganar. Presión máxima (${Math.round(pressRaw)}/100) — históricamente activa el máximo rendimiento en torneos eliminatorios.`
      : factors.drawSufficient
        ? `El empate es suficiente. Menor presión de resultado; puede llevar a un planteamiento conservador.`
        : `Motivación alta sin urgencia extrema. Situación favorable para un despliegue natural.`,
  );

  // ── 7. Motivation ─────────────────────────────────────────────────────────
  const motivRaw = linearNorm(factors.motivation, 1, 10) * 100;
  const motivSig: WeightedVariable["signal"] = factors.motivation >= 7 ? "positive" : "neutral";
  const motivVar = makeVar(
    "motivation",
    "Motivación",
    factors.motivation,
    "/10",
    motivRaw,
    w.motivation,
    motivSig,
    `Índice de motivación ${factors.motivation}/10. ` +
      (factors.motivation >= 8
        ? "Extremadamente motivados; clasificación o supervivencia en juego."
        : factors.motivation >= 6
          ? "Motivación sólida dentro de un contexto competitivo normal."
          : "Motivación moderada; riesgo de indiferencia táctica."),
  );

  // ── 8. Fatigue ─────────────────────────────────────────────────────────────
  const fatigueRaw = fatigueScore(factors, team);
  // High fatigue = negative signal
  const fatigueSig: WeightedVariable["signal"] = fatigueRaw >= 55 ? "negative" : fatigueRaw <= 30 ? "positive" : "neutral";
  const fatigueVar = makeVar(
    "fatigue",
    "Fatiga estimada",
    Math.round(fatigueRaw),
    "%",
    100 - fatigueRaw,  // normalised inverted: lower fatigue = higher score
    w.fatigue,
    fatigueSig,
    fatigueRaw >= 55
      ? `Fatiga elevada estimada (${Math.round(fatigueRaw)}%). Riesgo de rendimiento reducido en la segunda parte.`
      : fatigueRaw <= 30
        ? "Equipo descansado. Condición física favorable para un esfuerzo completo."
        : "Fatiga moderada. No compromete el rendimiento pero requiere gestión.",
  );

  // ── 9. Rotation risk ──────────────────────────────────────────────────────
  const rotRaw = linearNorm(factors.rotationRisk, 0, 10) * 100;
  // High rotation = negative
  const rotSig: WeightedVariable["signal"] = factors.rotationRisk >= 6 ? "negative" : factors.rotationRisk <= 2 ? "positive" : "neutral";
  const rotVar = makeVar(
    "rotation_risk",
    "Riesgo de rotación",
    factors.rotationRisk,
    "/10",
    100 - rotRaw,  // inverted: lower risk = higher score
    w.rotationRisk,
    rotSig,
    factors.rotationRisk >= 6
      ? `Riesgo alto de rotación (${factors.rotationRisk}/10). Posibles cambios significativos en el once titular.`
      : factors.rotationRisk <= 2
        ? "Plantel estable; once titular previsible y sin bajas forzadas."
        : `Rotación moderada (${factors.rotationRisk}/10); algunos cambios posibles sin impacto crítico.`,
  );

  // ── Assemble variables ─────────────────────────────────────────────────────
  const variables: WeightedVariable[] = [
    offVar, defVar, formVar, stabVar, consVar,
    pressVar, motivVar, fatigueVar, rotVar,
  ].sort((a, b) => b.contribution - a.contribution);

  // ── Overall score ──────────────────────────────────────────────────────────
  const totalContribution = variables.reduce((s, v) => s + v.contribution, 0);
  const overallScore = score100(totalContribution);

  // ── Tactical profile for narrative ────────────────────────────────────────
  const tactLabel = TACTICAL_LABELS[tacticalProfile];

  // ── Professional narrative ────────────────────────────────────────────────
  const narrative = buildNarrative(team, factors, overallScore, tactLabel, variables);

  return {
    teamId: team.id,
    teamName: team.name,
    offensiveStrength: offVar,
    defensiveStrength: defVar,
    recentForm: formVar,
    stability: stabVar,
    consistency: consVar,
    matchPressure: pressVar,
    motivation: motivVar,
    fatigue: fatigueVar,
    rotationRisk: rotVar,
    variables,
    overallScore,
    narrative,
  };
}

// ── Narrative builder ─────────────────────────────────────────────────────────

function buildNarrative(
  team: Team,
  factors: TeamEvalFactors,
  overallScore: number,
  tactLabel: string,
  variables: readonly WeightedVariable[],
): string {
  const strengthsRaw = variables.filter((v) => v.signal === "positive").slice(0, 2);
  const risksRaw     = variables.filter((v) => v.signal === "negative").slice(0, 2);

  const strengthsText = strengthsRaw.length > 0
    ? `Sus principales ventajas son: ${strengthsRaw.map((v) => v.label.toLowerCase()).join(" y ")}.`
    : "No presenta ventajas claras en ninguna dimensión crítica.";

  const risksText = risksRaw.length > 0
    ? `Los factores de riesgo más relevantes son: ${risksRaw.map((v) => v.label.toLowerCase()).join(" y ")}.`
    : "Sin factores de riesgo significativos identificados.";

  const powerLabel =
    overallScore >= 70 ? "equipo favorito"
    : overallScore >= 50 ? "equipo competitivo"
    : "equipo con limitaciones claras";

  return (
    `${team.name} (FIFA #${team.fifaRanking}) es un ${powerLabel} con un índice de inteligencia de ${overallScore}/100. ` +
    `Su sistema de juego se basa en ${tactLabel}. ` +
    strengthsText +
    " " +
    risksText +
    (factors.needsWin
      ? " La presión de la eliminación puede ser tanto un catalizador como un lastre."
      : "")
  );
}
