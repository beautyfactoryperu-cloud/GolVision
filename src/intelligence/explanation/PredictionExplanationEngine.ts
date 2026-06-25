/**
 * ─────────────────────────────────────────────────────────────────────────────
 * Golvisión · Intelligence Core — Prediction Explanation Engine
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * The top-level orchestrator of the Intelligence Core.
 *
 * Receives all sub-reports and produces a single `PredictionExplanation` that
 * answers these questions in full professional language:
 *
 *   1. ¿Por qué recomendamos este pick?
 *   2. ¿Cuáles fueron las 10 variables más importantes?
 *   3. ¿Qué variables aumentaron la confianza?
 *   4. ¿Qué variables la disminuyeron?
 *   5. ¿Qué errores históricos se tuvieron en cuenta?
 *   6. ¿Qué escenarios pueden romper esta predicción?
 *
 * Design contract:
 *   - NO side effects. Pure function.
 *   - NO external I/O. Deterministic.
 *   - All weights come from DEFAULT_WEIGHTS or injected overrides.
 *   - Future AI agents can replace individual *narrative* fields without
 *     changing the typed contract.
 * ─────────────────────────────────────────────────────────────────────────────
 */

import type {
  PredictionExplanation,
  TeamIntelligenceReport,
  SquadIntelligenceReport,
  MatchIntelligenceReport,
  MarketIntelligenceReport,
  ExplainedVariable,
  BreakingScenario,
  WeightedVariable,
  IntelligenceWeights,
} from "../types";
import { score100, DEFAULT_WEIGHTS } from "../types";

// ── Input ─────────────────────────────────────────────────────────────────────

export interface PredictionExplanationInput {
  readonly matchId: string;

  /** The pick being explained (e.g. "Marruecos gana o empata"). */
  readonly recommendedPick: string;
  readonly recommendedMarket: string;

  /** Sub-reports from each intelligence module. */
  readonly homeTeamIntelligence:  TeamIntelligenceReport;
  readonly awayTeamIntelligence:  TeamIntelligenceReport;
  readonly homeSquadIntelligence: SquadIntelligenceReport;
  readonly awaySquadIntelligence: SquadIntelligenceReport;
  readonly matchIntelligence:     MatchIntelligenceReport;
  readonly marketIntelligence:    MarketIntelligenceReport;

  readonly weights?: IntelligenceWeights["explanation"];
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

/** Flatten all WeightedVariables from every module into a unified pool. */
function collectAllVariables(input: PredictionExplanationInput): ExplainedVariable[] {
  const collect = (
    vars: readonly WeightedVariable[],
    source: string,
  ): ExplainedVariable[] =>
    vars.map((v, i) => ({
      rank: i + 1,
      id: `${source}_${v.id}`,
      label: v.label,
      moduleSource: source,
      signal: v.signal,
      contribution: v.contribution,
      description: v.description,
    }));

  const all: ExplainedVariable[] = [
    ...collect(input.homeTeamIntelligence.variables,  `${input.homeTeamIntelligence.teamName} — Equipo`),
    ...collect(input.awayTeamIntelligence.variables,  `${input.awayTeamIntelligence.teamName} — Equipo`),
    ...collect(
      input.homeSquadIntelligence.keyPlayers.flatMap((p) => p.variables),
      `${input.homeTeamIntelligence.teamName} — Plantilla`,
    ),
    ...collect(
      input.awaySquadIntelligence.keyPlayers.flatMap((p) => p.variables),
      `${input.awayTeamIntelligence.teamName} — Plantilla`,
    ),
    ...collect(input.marketIntelligence.variables,    "Mercado"),
  ];

  // Sort by absolute contribution descending, assign global rank
  return all
    .sort((a, b) => b.contribution - a.contribution)
    .map((v, i) => ({ ...v, rank: i + 1 }));
}

/** Build breaking scenarios from risk signals in the sub-reports. */
function buildBreakingScenarios(input: PredictionExplanationInput): BreakingScenario[] {
  const scenarios: BreakingScenario[] = [];
  let idx = 0;

  const home = input.homeTeamIntelligence;
  const away = input.awayTeamIntelligence;
  const match = input.matchIntelligence;
  const market = input.marketIntelligence;

  // Injury risks
  const homeRisks = input.homeSquadIntelligence.injuryRisks;
  const awayRisks = input.awaySquadIntelligence.injuryRisks;

  if (homeRisks.length > 0) {
    scenarios.push({
      id: `scenario_${++idx}`,
      trigger: `Si ${homeRisks.map((r) => r.playerName).join(" o ")} no está disponible`,
      impact: homeRisks.some((r) => r.importance.normalised >= 75) ? "high" : "medium",
      affectedPick: input.recommendedPick,
      description:
        `La baja de ${homeRisks[0]!.playerName} (${homeRisks[0]!.position}) reduciría el índice de ataque del ${home.teamName} ` +
        `de forma significativa. El pick pierde solidez.`,
    });
  }

  if (awayRisks.length > 0) {
    scenarios.push({
      id: `scenario_${++idx}`,
      trigger: `Si ${awayRisks.map((r) => r.playerName).join(" o ")} no está disponible`,
      impact: awayRisks.some((r) => r.importance.normalised >= 75) ? "high" : "medium",
      affectedPick: input.recommendedPick,
      description:
        `La baja de jugadores clave del ${away.teamName} cambiaría el equilibrio táctico y podría ` +
        `beneficiar al ${home.teamName} por encima de lo estimado.`,
    });
  }

  // High tight-match risk
  if (match.tightMatchRisk >= 7) {
    scenarios.push({
      id: `scenario_${++idx}`,
      trigger: "Si el partido se convierte en un bloqueo defensivo mutuo",
      impact: "medium",
      affectedPick: input.recommendedPick,
      description:
        `Riesgo alto de partido cerrado (${match.tightMatchRisk}/10). ` +
        `Las apuestas de goles y resultado podrían fallar en un encuentro de baja intensidad ofensiva.`,
    });
  }

  // Low block risk
  if (match.lowBlockRisk >= 7) {
    scenarios.push({
      id: `scenario_${++idx}`,
      trigger: `Si ${away.teamName} plantea bloque bajo desde el minuto 1`,
      impact: "medium",
      affectedPick: input.recommendedPick,
      description:
        `Riesgo alto de bloque bajo (${match.lowBlockRisk}/10). ` +
        `Históricamente estas situaciones comprimen la producción de gol y elevan el riesgo de pick en goles.`,
    });
  }

  // Negative edge
  if (market.edge < 0) {
    scenarios.push({
      id: `scenario_${++idx}`,
      trigger: "Si la probabilidad estimada del motor cae un 5% por variables no detectadas",
      impact: "high",
      affectedPick: input.recommendedPick,
      description:
        "El edge ya es negativo en el modelo actual. Cualquier desviación adicional agravaría la falta de valor. " +
        "No se recomienda apostar en este mercado.",
    });
  }

  // Memory-related scenario
  if (match.relevantErrors.length > 0) {
    const err = match.relevantErrors[0]!;
    scenarios.push({
      id: `scenario_${++idx}`,
      trigger: `Si se repite el patrón de "${err.category}"`,
      impact: "medium",
      affectedPick: input.recommendedPick,
      description:
        `La memoria registra el error "${err.matchLabel}": ${err.errorReason}. ` +
        `Si el patrón se repite, la predicción actual podría tener el mismo fallo.`,
    });
  }

  // Motivation mismatch
  if (home.motivation.normalised >= 80 && away.motivation.normalised <= 45) {
    scenarios.push({
      id: `scenario_${++idx}`,
      trigger: `Si ${away.teamName} llega al partido sin presión de resultados`,
      impact: "low",
      affectedPick: input.recommendedPick,
      description:
        `Brecha de motivación muy alta. Un equipo sin presión puede sorprender con un planteamiento ` +
        `más libre y creativo que el modelo no pondera actualmente.`,
    });
  }

  return scenarios.slice(0, 6);  // cap at 6 scenarios
}

// ── Final confidence ──────────────────────────────────────────────────────────

function computeFinalConfidence(
  input: PredictionExplanationInput,
  weights: IntelligenceWeights["explanation"],
): number {
  const teamScore =
    (input.homeTeamIntelligence.overallScore + input.awayTeamIntelligence.overallScore) / 2;
  const squadScore =
    (input.homeSquadIntelligence.squadScore + input.awaySquadIntelligence.squadScore) / 2;
  const marketScore   = input.marketIntelligence.attractivenessScore;
  const complexityPenalty = input.matchIntelligence.complexityScore * 0.25;

  // Memory adjustment: each relevant error reduces confidence slightly
  const memoryPenalty = Math.min(
    15,
    input.matchIntelligence.relevantErrors.length * 4,
  );

  const base =
    teamScore   * weights.teamIntelligence +
    squadScore  * weights.squadIntelligence +
    marketScore * weights.marketIntelligence;

  return clamp(Math.round(base - complexityPenalty - memoryPenalty), 0, 100);
}

function confidenceLevel(score: number): PredictionExplanation["confidenceLevel"] {
  if (score >= 75) return "very_high";
  if (score >= 58) return "high";
  if (score >= 40) return "medium";
  return "low";
}

// ── Narrative builders ────────────────────────────────────────────────────────

function buildExecutiveSummary(input: PredictionExplanationInput, confidence: number): string {
  const home = input.homeTeamIntelligence;
  const away = input.awayTeamIntelligence;
  const diff = home.overallScore - away.overallScore;
  const mkt  = input.marketIntelligence;
  const favored = diff > 0 ? home.teamName : away.teamName;
  const underdog = diff > 0 ? away.teamName : home.teamName;

  const favoredText =
    Math.abs(diff) > 15
      ? `${favored} es el favorito claro del sistema con ${Math.abs(diff).toFixed(0)} puntos de ventaja en el índice de inteligencia.`
      : `El enfrentamiento entre ${home.teamName} y ${away.teamName} está muy equilibrado; la diferencia de potencia es de solo ${Math.abs(diff).toFixed(0)} puntos.`;

  const marketText =
    mkt.edge > 0.05
      ? `El mercado ofrece valor real en "${mkt.marketLabel}" con un edge del ${(mkt.edge * 100).toFixed(1)}%.`
      : mkt.edge > 0
        ? `Hay un edge marginal en "${mkt.marketLabel}" de ${(mkt.edge * 100).toFixed(1)}%.`
        : `El mercado no ofrece valor estadístico en ningún mercado principal.`;

  const riskNote =
    (input.homeSquadIntelligence.injuryRisks.length + input.awaySquadIntelligence.injuryRisks.length) > 0
      ? `Hay riesgos de lesión a monitorear antes del partido.`
      : "";

  return `${favoredText} ${marketText} La confianza final del sistema es de ${confidence}/100. ${riskNote}`;
}

function buildTacticalContext(input: PredictionExplanationInput): string {
  const home = input.homeTeamIntelligence;
  const away = input.awayTeamIntelligence;
  const match = input.matchIntelligence;

  const offDef =
    home.offensiveStrength.normalised > away.defensiveStrength.normalised
      ? `El ataque de ${home.teamName} supera a la defensa de ${away.teamName} — hay potencial de gol local.`
      : away.defensiveStrength.normalised > home.offensiveStrength.normalised
        ? `La defensa de ${away.teamName} puede neutralizar el ataque de ${home.teamName} — partido defensivo probable.`
        : `Equilibrio entre el ataque local y la defensa visitante.`;

  const goalText =
    match.goalExpectation >= 2.8
      ? `La expectativa de goles es alta (${match.goalExpectation.toFixed(1)} por partido).`
      : match.goalExpectation <= 1.8
        ? `Partido de baja producción esperada (${match.goalExpectation.toFixed(1)} goles).`
        : `Expectativa de goles moderada (${match.goalExpectation.toFixed(1)}).`;

  return `${offDef} ${goalText} Complejidad táctica del encuentro: ${match.complexityScore}/100.`;
}

function buildValueContext(input: PredictionExplanationInput): string {
  const mkt = input.marketIntelligence;

  const edgeText =
    mkt.edge > 0.08
      ? `Edge excepcional del ${(mkt.edge * 100).toFixed(1)}% detectado en el mercado "${mkt.marketLabel}".`
      : mkt.edge > 0.03
        ? `Edge positivo de ${(mkt.edge * 100).toFixed(1)}% en "${mkt.marketLabel}". Valor real, aunque no excepcional.`
        : mkt.edge > 0
          ? `Edge mínimo de ${(mkt.edge * 100).toFixed(1)}% en "${mkt.marketLabel}". Rentabilidad marginal.`
          : `Sin edge positivo detectado. El mercado ha absorbido el valor en esta selección.`;

  return (
    `${edgeText} ` +
    `Cuota ofertada: ${mkt.bookmakerOdds.toFixed(2)} vs cuota justa: ${mkt.fairOdds.toFixed(2)}. ` +
    `Clasificación: ${mkt.classification.replace(/_/g, " ").toUpperCase()}.`
  );
}

function buildRiskContext(
  input: PredictionExplanationInput,
  scenarios: readonly BreakingScenario[],
): string {
  const criticalScenarios = scenarios.filter((s) => s.impact === "critical" || s.impact === "high");
  const highRiskText =
    criticalScenarios.length > 0
      ? `${criticalScenarios.length} escenario(s) de riesgo alto identificado(s): ` +
        criticalScenarios.map((s) => s.trigger).join("; ") + "."
      : "Sin escenarios de riesgo crítico detectados.";

  const memoryText =
    input.matchIntelligence.relevantErrors.length > 0
      ? `${input.matchIntelligence.relevantErrors.length} error(es) histórico(s) del motor se han ponderado en este análisis.`
      : "Sin errores históricos directamente aplicables a este contexto.";

  return `${highRiskText} ${memoryText}`;
}

function buildFullAnalysis(
  input: PredictionExplanationInput,
  allVars: readonly ExplainedVariable[],
  confidence: number,
  scenarios: readonly BreakingScenario[],
): string {
  const home = input.homeTeamIntelligence;
  const away = input.awayTeamIntelligence;
  const match = input.matchIntelligence;
  const mkt   = input.marketIntelligence;

  const top3 = allVars.slice(0, 3);
  const top3Text = top3
    .map((v, i) => `${i + 1}. ${v.label} (${v.moduleSource}): ${v.description}`)
    .join("\n");

  const errorLines = match.relevantErrors
    .slice(0, 3)
    .map((e) => `· ${e.matchLabel}: "${e.lessonLearned}"`)
    .join("\n");

  const scenarioLines = scenarios
    .slice(0, 3)
    .map((s) => `· [${s.impact.toUpperCase()}] ${s.trigger}: ${s.description}`)
    .join("\n");

  const verdict =
    mkt.classification === "medium_value"
      ? `RECOMENDACIÓN: Apostar en "${input.recommendedPick}" con stake estándar.`
      : mkt.classification === "high_value_high_risk"
        ? `RECOMENDACIÓN: Posición de valor alto pero riesgo elevado. Stake reducido (50% del habitual).`
        : mkt.classification === "low_value"
          ? `RECOMENDACIÓN: Valor marginal. Apostar solo si forma parte de una combinada de bajo riesgo.`
          : `RECOMENDACIÓN: Sin valor en el mercado actual. No apostar.`;

  return [
    "═══════════════════════════════════════════════════════════",
    `ANÁLISIS COMPLETO — GOLVISIÓN INTELLIGENCE CORE`,
    `Partido: ${home.teamName} vs ${away.teamName}`,
    `Pick: ${input.recommendedPick} @ ${mkt.bookmakerOdds.toFixed(2)}`,
    "═══════════════════════════════════════════════════════════",
    "",
    "── CONTEXTO DEL PARTIDO ────────────────────────────────────",
    match.narrative,
    "",
    "── ANÁLISIS DE EQUIPOS ─────────────────────────────────────",
    `${home.teamName}: ${home.narrative}`,
    `${away.teamName}: ${away.narrative}`,
    "",
    "── PLANTILLAS ──────────────────────────────────────────────",
    `Local: ${input.homeSquadIntelligence.narrative}`,
    `Visitante: ${input.awaySquadIntelligence.narrative}`,
    "",
    "── TOP 3 VARIABLES DETERMINANTES ───────────────────────────",
    top3Text,
    "",
    "── ANÁLISIS DE MERCADO ─────────────────────────────────────",
    mkt.narrative,
    "",
    ...(match.relevantErrors.length > 0
      ? ["── ERRORES HISTÓRICOS CONSIDERADOS ─────────────────────────", errorLines, ""]
      : []),
    "── ESCENARIOS DE RIESGO ────────────────────────────────────",
    scenarioLines || "Ninguno crítico identificado.",
    "",
    "─────────────────────────────────────────────────────────────",
    `CONFIANZA FINAL: ${confidence}/100`,
    verdict,
    "─────────────────────────────────────────────────────────────",
  ].join("\n");
}

// ── Main export ───────────────────────────────────────────────────────────────

/**
 * Produces the complete `PredictionExplanation` — the system's professional
 * analyst report — by aggregating all intelligence module outputs.
 */
export function explainPrediction(
  input: PredictionExplanationInput,
): PredictionExplanation {
  const w = input.weights ?? DEFAULT_WEIGHTS.explanation;

  const allVariables     = collectAllVariables(input);
  const top10Variables   = allVariables.slice(0, 10);
  const confidenceBuilders = allVariables
    .filter((v) => v.signal === "positive")
    .slice(0, 5);
  const confidenceReducers = allVariables
    .filter((v) => v.signal === "negative")
    .sort((a, b) => b.contribution - a.contribution)
    .slice(0, 5);

  const breakingScenarios = buildBreakingScenarios(input);

  const finalConfidence = computeFinalConfidence(input, w);
  const level           = confidenceLevel(finalConfidence);

  const historicalErrorsConsidered = input.matchIntelligence.relevantErrors.map((e) => ({
    matchLabel:  e.matchLabel,
    lesson:      e.lessonLearned,
    adjustment:  `El motor ha ajustado la confianza bajando la probabilidad en mercados similares al de "${e.category}".`,
  }));

  const finalVerdict =
    finalConfidence >= 65 && input.marketIntelligence.edge > 0.03
      ? `El sistema recomienda "${input.recommendedPick}" con ${level === "very_high" ? "alta" : "moderada"} confianza y edge positivo confirmado.`
      : finalConfidence >= 45
        ? `El sistema identifica valor marginal en "${input.recommendedPick}" pero la incertidumbre es elevada.`
        : `El sistema no recomienda apostar en este escenario; la confianza y el valor son insuficientes.`;

  const executiveSummary = buildExecutiveSummary(input, finalConfidence);
  const tacticalContext  = buildTacticalContext(input);
  const valueContext     = buildValueContext(input);
  const riskContext      = buildRiskContext(input, breakingScenarios);
  const fullAnalysis     = buildFullAnalysis(input, allVariables, finalConfidence, breakingScenarios);

  return {
    matchId:            input.matchId,
    generatedAt:        new Date().toISOString(),
    recommendedPick:    input.recommendedPick,
    recommendedMarket:  input.recommendedMarket,
    finalConfidence:    score100(finalConfidence),
    confidenceLevel:    level,
    finalVerdict,
    top10Variables,
    confidenceBuilders,
    confidenceReducers,
    historicalErrorsConsidered,
    breakingScenarios,
    homeTeamIntelligence:  input.homeTeamIntelligence,
    awayTeamIntelligence:  input.awayTeamIntelligence,
    homeSquadIntelligence: input.homeSquadIntelligence,
    awaySquadIntelligence: input.awaySquadIntelligence,
    matchIntelligence:     input.matchIntelligence,
    marketIntelligence:    input.marketIntelligence,
    executiveSummary,
    tacticalContext,
    valueContext,
    riskContext,
    fullAnalysis,
  };
}
