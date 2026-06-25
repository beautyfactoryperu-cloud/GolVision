/**
 * ─────────────────────────────────────────────────────────────────────────────
 * Golvisión · Intelligence Core — Match Intelligence Module
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * Combines Team Intelligence + Squad Intelligence + match context + memory
 * errors into a single `MatchIntelligenceReport`.
 *
 * Responsibility:
 *   - Compute the power differential between the two teams.
 *   - Interpret the head-to-head record.
 *   - Surface relevant historical errors from memory.
 *   - Produce a complexity score (how hard this match is to predict).
 *   - Write a professional match context narrative.
 *
 * This module does NOT produce picks or odds analysis — those are handled by
 * MarketIntelligence. It focuses exclusively on the football context.
 * ─────────────────────────────────────────────────────────────────────────────
 */

import type {
  TeamIntelligenceReport,
  SquadIntelligenceReport,
  MatchIntelligenceReport,
  HeadToHeadRecord,
} from "../types";
import { score100 } from "../types";

// ── Types ─────────────────────────────────────────────────────────────────────

export interface RelevantError {
  readonly matchLabel: string;
  readonly errorReason: string;
  readonly lessonLearned: string;
  readonly category: string;
}

export interface MatchIntelligenceInput {
  readonly matchId: string;

  readonly homeTeamReport:   TeamIntelligenceReport;
  readonly awayTeamReport:   TeamIntelligenceReport;
  readonly homeSquadReport:  SquadIntelligenceReport;
  readonly awaySquadReport:  SquadIntelligenceReport;

  /** Raw match context (from existing engine). */
  readonly tightMatchRisk:   number;  // 0-10
  readonly lowBlockRisk:     number;  // 0-10
  readonly goalExpectation:  number;  // expected total goals

  /**
   * Relevant past errors from the memory store.
   * Filtered by the caller before passing — typically by category or team.
   */
  readonly relevantErrors: readonly RelevantError[];

  /** Optional head-to-head data. If absent, defaults to "No hay datos". */
  readonly headToHead?: Partial<HeadToHeadRecord>;
}

// ── Head-to-head builder ──────────────────────────────────────────────────────

function buildH2H(partial?: Partial<HeadToHeadRecord>): HeadToHeadRecord {
  const homeWins = partial?.homeWins   ?? 0;
  const draws    = partial?.draws      ?? 0;
  const awayWins = partial?.awayWins   ?? 0;
  const total    = homeWins + draws + awayWins;

  if (total === 0) {
    return {
      homeWins: 0,
      draws: 0,
      awayWins: 0,
      totalMeetings: 0,
      pattern:
        "Sin historial directo disponible. El sistema basa el análisis en datos actuales del torneo.",
    };
  }

  const dominance =
    homeWins > awayWins + 1 ? "El local domina históricamente el enfrentamiento."
    : awayWins > homeWins + 1 ? "El visitante históricamente tiene ventaja en este cruce."
    : draws >= homeWins && draws >= awayWins ? "El historial de este enfrentamiento está marcado por empates frecuentes."
    : "El enfrentamiento histórico está muy equilibrado.";

  return {
    homeWins,
    draws,
    awayWins,
    totalMeetings: total,
    pattern: dominance,
  };
}

// ── Complexity score ──────────────────────────────────────────────────────────
// Higher = harder to predict = lower final confidence.

function computeComplexity(input: MatchIntelligenceInput, powerDiff: number): number {
  let complexity = 30;  // baseline

  // Small power gap → harder to predict
  if (Math.abs(powerDiff) < 10) complexity += 25;
  else if (Math.abs(powerDiff) < 25) complexity += 10;

  // High tight-match risk
  complexity += input.tightMatchRisk * 2.5;

  // High low-block risk → fewer goals → harder to bet on correct scoreline
  complexity += input.lowBlockRisk * 1.8;

  // Memory errors on similar matches
  complexity += Math.min(15, input.relevantErrors.length * 5);

  // Injury risks from both squads
  const homeRisks = input.homeSquadReport.injuryRisks.length;
  const awayRisks = input.awaySquadReport.injuryRisks.length;
  complexity += (homeRisks + awayRisks) * 4;

  return Math.max(0, Math.min(100, Math.round(complexity)));
}

// ── Narrative builder ─────────────────────────────────────────────────────────

function buildMatchNarrative(
  home: TeamIntelligenceReport,
  away: TeamIntelligenceReport,
  powerDiff: number,
  h2h: HeadToHeadRecord,
  input: MatchIntelligenceInput,
  complexityScore: number,
): string {
  const powerText =
    powerDiff > 15
      ? `${home.teamName} parte como favorito claro (ventaja de ${powerDiff.toFixed(0)} puntos en el índice de inteligencia).`
      : powerDiff < -15
        ? `${away.teamName} es el favorito del sistema (${Math.abs(powerDiff).toFixed(0)} puntos de ventaja).`
        : `Enfrentamiento muy equilibrado; diferencia de potencia de solo ${Math.abs(powerDiff).toFixed(0)} puntos.`;

  const goalText =
    input.goalExpectation >= 2.8
      ? `Se esperan ${input.goalExpectation.toFixed(1)} goles — partido ofensivo.`
      : input.goalExpectation <= 1.8
        ? `Partido de baja producción esperada (${input.goalExpectation.toFixed(1)} goles).`
        : `Expectativa moderada de ${input.goalExpectation.toFixed(1)} goles.`;

  const errorNote =
    input.relevantErrors.length > 0
      ? ` La memoria del sistema ha identificado ${input.relevantErrors.length} error(es) histórico(s) relevante(s) para este contexto.`
      : "";

  const complexityText =
    complexityScore >= 65
      ? `Predicción de alta complejidad (${complexityScore}/100); se recomienda reducir el tamaño de apuesta.`
      : complexityScore >= 40
        ? `Complejidad moderada (${complexityScore}/100); análisis con confianza razonable.`
        : `Partido analíticamente accesible (${complexityScore}/100); las variables apuntan en una dirección clara.`;

  return (
    `${powerText} ${h2h.pattern} ${goalText}${errorNote} ${complexityText}`
  );
}

// ── Main export ───────────────────────────────────────────────────────────────

/**
 * Combines all intelligence sub-reports into a comprehensive
 * `MatchIntelligenceReport`.
 */
export function analyseMatch(input: MatchIntelligenceInput): MatchIntelligenceReport {
  const h2h = buildH2H(input.headToHead);

  // Power differential: home − away in normalised [−100, +100]
  const powerDifferential =
    input.homeTeamReport.overallScore - input.awayTeamReport.overallScore;

  const complexityScore = computeComplexity(input, powerDifferential);

  const narrative = buildMatchNarrative(
    input.homeTeamReport,
    input.awayTeamReport,
    powerDifferential,
    h2h,
    input,
    complexityScore,
  );

  return {
    matchId:           input.matchId,
    homeTeamId:        input.homeTeamReport.teamId,
    awayTeamId:        input.awayTeamReport.teamId,
    homeTeamReport:    input.homeTeamReport,
    awayTeamReport:    input.awayTeamReport,
    homeSquadReport:   input.homeSquadReport,
    awaySquadReport:   input.awaySquadReport,
    powerDifferential,
    headToHead:        h2h,
    relevantErrors:    input.relevantErrors,
    tightMatchRisk:    input.tightMatchRisk,
    lowBlockRisk:      input.lowBlockRisk,
    goalExpectation:   input.goalExpectation,
    complexityScore:   score100(complexityScore),
    narrative,
  };
}
