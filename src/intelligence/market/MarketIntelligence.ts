/**
 * ─────────────────────────────────────────────────────────────────────────────
 * Golvisión · Intelligence Core — Market Intelligence Module
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * Analyses a single betting market and produces a fully-scored
 * `MarketIntelligenceReport` with five dimensions:
 *
 *   oddsValue     — how fair the bookmaker's price is vs. our estimate
 *   edgeStrength  — magnitude and quality of the edge
 *   riskLevel     — overall bet risk (inverse → higher = safer)
 *   confidence    — how confident the model is in the estimated probability
 *   volatility    — how sensitive the outcome is to small changes in variables
 *
 * All computations are deterministic and based on the same probability
 * estimates the existing engine already produces. No external data needed.
 * ─────────────────────────────────────────────────────────────────────────────
 */

import type {
  MarketIntelligenceReport,
  WeightedVariable,
  IntelligenceWeights,
} from "../types";
import { score100, weight, DEFAULT_WEIGHTS } from "../types";

// ── Helpers ───────────────────────────────────────────────────────────────────

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function linearNorm(v: number, min: number, max: number): number {
  if (max === min) return 50;
  return clamp(((v - min) / (max - min)) * 100, 0, 100);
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
  const ns = score100(normalised);
  return {
    id,
    label,
    rawValue,
    unit,
    normalised: ns,
    weight: weight(w),
    contribution: ns * w,
    signal,
    description,
  };
}

// ── Classification ────────────────────────────────────────────────────────────

function classifyMarket(
  edge: number,
  estimatedProbability: number,
  bookmakerOdds: number,
): MarketIntelligenceReport["classification"] {
  if (edge <= 0) return "no_bet";
  if (edge < 0.04) return "low_value";
  // High risk: either low probability or very high odds
  if (estimatedProbability < 0.35 || bookmakerOdds >= 4.0) return "high_value_high_risk";
  return "medium_value";
}

// ── Volatility proxy ──────────────────────────────────────────────────────────
// We estimate volatility based on how close the estimated probability is to 50%.
// Bets near 50% are more volatile because a small probability shift changes the
// expected value significantly.

function computeVolatility(estimatedProbability: number, matchComplexity: number): number {
  const distFrom50 = Math.abs(estimatedProbability - 0.5);
  // Low distance from 0.5 → high volatility
  const probVolatility = (0.5 - distFrom50) * 200;  // [0, 100]
  // Complex matches add volatility
  const contextVolatility = matchComplexity * 0.4;
  return clamp(probVolatility * 0.6 + contextVolatility * 0.4, 0, 100);
}

// ── Confidence from model internal agreement ──────────────────────────────────

function computeModelConfidence(
  estimatedProbability: number,
  impliedProbability: number,
  matchComplexity: number,
): number {
  // Large gap between estimated and implied → stronger conviction but also
  // possible model error → moderate confidence.
  const gap = Math.abs(estimatedProbability - impliedProbability);
  const gapConfidence = gap > 0.15 ? 70 : gap > 0.05 ? 50 : 35;

  // High complexity → lower confidence
  const complexityPenalty = matchComplexity * 0.4;

  return clamp(gapConfidence - complexityPenalty + 20, 10, 90);
}

// ── Main export ───────────────────────────────────────────────────────────────

export interface MarketIntelligenceInput {
  readonly marketKey: string;
  readonly marketLabel: string;
  readonly bookmakerOdds: number;
  /** Probability estimated by the existing engine (0–1). */
  readonly estimatedProbability: number;
  /** Match complexity score [0–100] from MatchIntelligence. */
  readonly matchComplexity: number;
  readonly weights?: IntelligenceWeights["market"];
}

/**
 * Analyses one betting market and returns a full `MarketIntelligenceReport`.
 */
export function analyseMarket(input: MarketIntelligenceInput): MarketIntelligenceReport {
  const { marketKey, marketLabel, bookmakerOdds, estimatedProbability, matchComplexity } = input;
  const w = input.weights ?? DEFAULT_WEIGHTS.market;

  const impliedProbability  = 1 / bookmakerOdds;
  const fairOdds            = estimatedProbability > 0 ? 1 / estimatedProbability : 999;
  const edge                = estimatedProbability - impliedProbability;

  // ── 1. Odds value ─────────────────────────────────────────────────────────
  // How far above fair value is the bookmaker's price?
  // A score of 100 = perfectly priced; scores > 50 = underpriced (we get value).
  const oddsGap = fairOdds - bookmakerOdds;
  const oddsNorm = linearNorm(oddsGap, -3, 3) ;  // [-3, +3] covers most markets
  const oddsSig: WeightedVariable["signal"] = oddsGap > 0.1 ? "positive" : oddsGap < -0.1 ? "negative" : "neutral";
  const oddsVar = makeVar(
    "odds_value",
    "Valor de cuota",
    bookmakerOdds,
    "x",
    oddsNorm,
    w.oddsValue,
    oddsSig,
    oddsGap > 0.15
      ? `Cuota de mercado (${bookmakerOdds.toFixed(2)}) por encima de la justa (${fairOdds.toFixed(2)}). El mercado subestima la probabilidad real.`
      : oddsGap < -0.10
        ? `Cuota de mercado (${bookmakerOdds.toFixed(2)}) por debajo de la justa (${fairOdds.toFixed(2)}). El mercado sobrestima la probabilidad; no hay valor.`
        : `Cuota ajustada (${bookmakerOdds.toFixed(2)} vs justa ${fairOdds.toFixed(2)}). Margen mínimo de valor.`,
  );

  // ── 2. Edge strength ──────────────────────────────────────────────────────
  // Edge = estimatedProbability − impliedProbability
  // [-1, +1] mapped to [0, 100] with midpoint at 0.
  const edgeNorm = linearNorm(edge, -0.20, 0.20);
  const edgeSig: WeightedVariable["signal"] = edge > 0.03 ? "positive" : edge < -0.03 ? "negative" : "neutral";
  const edgeVar = makeVar(
    "edge_strength",
    "Fuerza del edge",
    Math.round(edge * 1000) / 10,
    "%",
    edgeNorm,
    w.edgeStrength,
    edgeSig,
    edge > 0.08
      ? `Edge positivo sólido de ${(edge * 100).toFixed(1)}%. El sistema tiene una ventaja clara sobre el mercado.`
      : edge > 0.03
        ? `Edge positivo moderado de ${(edge * 100).toFixed(1)}%. Valor detectado, aunque no excepcional.`
        : edge > 0
          ? `Edge apenas positivo (${(edge * 100).toFixed(1)}%). Margen marginal; considerar otras opciones.`
          : `Edge negativo (${(edge * 100).toFixed(1)}%). Esta cuota no ofrece valor según el modelo.`,
  );

  // ── 3. Risk level ─────────────────────────────────────────────────────────
  // Low probability = high risk; high odds = high risk.
  // Normalise inversely so high score = low risk.
  const riskRaw = 100 - linearNorm(estimatedProbability, 0.10, 0.85);
  const riskSig: WeightedVariable["signal"] = riskRaw <= 35 ? "positive" : riskRaw >= 65 ? "negative" : "neutral";
  const riskVar = makeVar(
    "risk_level",
    "Nivel de riesgo",
    Math.round(estimatedProbability * 100),
    "%",
    100 - riskRaw,  // high score = low risk
    w.riskLevel,
    riskSig,
    estimatedProbability >= 0.60
      ? `Probabilidad estimada alta (${(estimatedProbability * 100).toFixed(0)}%). Riesgo bajo; escenario probable.`
      : estimatedProbability >= 0.40
        ? `Probabilidad intermedia (${(estimatedProbability * 100).toFixed(0)}%). Riesgo moderado; partido abierto.`
        : `Probabilidad baja (${(estimatedProbability * 100).toFixed(0)}%). Apuesta de alto riesgo; tamaño reducido recomendado.`,
  );

  // ── 4. Model confidence ───────────────────────────────────────────────────
  const confRaw = computeModelConfidence(estimatedProbability, impliedProbability, matchComplexity);
  const confSig: WeightedVariable["signal"] = confRaw >= 60 ? "positive" : confRaw <= 35 ? "negative" : "neutral";
  const confVar = makeVar(
    "confidence",
    "Confianza del modelo",
    Math.round(confRaw),
    "%",
    confRaw,
    w.confidence,
    confSig,
    confRaw >= 65
      ? `Alta confianza del modelo en esta estimación. El gap entre probabilidad estimada e implícita está bien fundamentado.`
      : confRaw >= 40
        ? `Confianza moderada. El modelo detecta valor pero la incertidumbre del partido introduce varianza.`
        : `Confianza baja. Alta complejidad del partido y gap de probabilidad débil; proceder con cautela.`,
  );

  // ── 5. Volatility ─────────────────────────────────────────────────────────
  const volRaw = computeVolatility(estimatedProbability, matchComplexity);
  // High volatility = negative signal for confident betting
  const volSig: WeightedVariable["signal"] = volRaw >= 60 ? "negative" : volRaw <= 30 ? "positive" : "neutral";
  const volVar = makeVar(
    "volatility",
    "Volatilidad estimada",
    Math.round(volRaw),
    "%",
    100 - volRaw,  // inverted: low volatility = high score
    w.volatility,
    volSig,
    volRaw >= 60
      ? `Alta volatilidad (${Math.round(volRaw)}%). Pequeñas variaciones en el partido pueden invalidar la predicción.`
      : volRaw <= 30
        ? `Baja volatilidad. El escenario predicho es robusto ante variaciones menores del partido.`
        : `Volatilidad moderada. La predicción es razonablemente estable.`,
  );

  // ── Assemble ──────────────────────────────────────────────────────────────
  const vars: WeightedVariable[] = [oddsVar, edgeVar, riskVar, confVar, volVar]
    .sort((a, b) => b.contribution - a.contribution);

  const totalContrib = vars.reduce((s, v) => s + v.contribution, 0);
  const attractivenessScore = score100(totalContrib);

  const classification = classifyMarket(edge, estimatedProbability, bookmakerOdds);

  const narrative = buildMarketNarrative(
    marketLabel, bookmakerOdds, edge, estimatedProbability, fairOdds,
    attractivenessScore, classification,
  );

  return {
    marketKey,
    marketLabel,
    bookmakerOdds,
    estimatedProbability,
    impliedProbability,
    fairOdds,
    edge,
    oddsValue:    oddsVar,
    edgeStrength: edgeVar,
    riskLevel:    riskVar,
    confidence:   confVar,
    volatility:   volVar,
    variables:    vars,
    attractivenessScore,
    classification,
    narrative,
  };
}

function buildMarketNarrative(
  label: string,
  odds: number,
  edge: number,
  prob: number,
  fair: number,
  score: number,
  classification: MarketIntelligenceReport["classification"],
): string {
  const classLabel: Record<MarketIntelligenceReport["classification"], string> = {
    no_bet:              "SIN VALOR — NO apostar",
    low_value:           "valor bajo",
    medium_value:        "VALOR MEDIO — recomendado",
    high_value_high_risk: "ALTO VALOR / ALTO RIESGO",
  };

  return (
    `Mercado: ${label} @ ${odds.toFixed(2)}. ` +
    `Probabilidad estimada: ${(prob * 100).toFixed(1)}% vs implícita: ${(1 / odds * 100).toFixed(1)}%. ` +
    `Cuota justa: ${fair.toFixed(2)}. Edge: ${(edge * 100).toFixed(2)}%. ` +
    `Clasificación: ${classLabel[classification]}. ` +
    `Puntuación de atractivo: ${score}/100.`
  );
}
