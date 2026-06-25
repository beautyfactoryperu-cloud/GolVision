/**
 * ─────────────────────────────────────────────────────────────────────────────
 * Golvisión · Source Reliability — Assessment Engine
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * Pure functions — no side effects.
 * Takes a data source + contextual signals and returns a full
 * ReliabilityAssessment with score, flags, and human-readable reasoning.
 * ─────────────────────────────────────────────────────────────────────────────
 */

import type { SourceTier, ReliabilityAssessment } from "./types";
import { getSource } from "./knownSources";

// ── Staleness penalties ───────────────────────────────────────────────────────
// Older data is less reliable. Penalties are cumulative caps.

const STALENESS_PENALTIES: readonly { hoursThreshold: number; penalty: number }[] = [
  { hoursThreshold:  1, penalty:  0  },  // < 1 h  → no penalty
  { hoursThreshold:  6, penalty:  5  },  // < 6 h  → -5
  { hoursThreshold: 24, penalty: 12  },  // < 24 h → -12
  { hoursThreshold: 72, penalty: 22  },  // < 72 h → -22
  { hoursThreshold: Infinity, penalty: 35 }, // very old → -35
];

function stalenessPenalty(ageHours: number): number {
  for (const rule of STALENESS_PENALTIES) {
    if (ageHours < rule.hoursThreshold) return rule.penalty;
  }
  return 35;
}

// ── Tier flags ────────────────────────────────────────────────────────────────

/**
 * Tiers that can directly impact predictions without manual review.
 * low_trust and rumor always require confirmation first.
 */
const CAN_IMPACT_DIRECTLY: ReadonlySet<SourceTier> = new Set([
  "official",
  "high_trust",
  "medium_trust",
]);

/**
 * Entity types whose data is sensitive enough to always require confirmation
 * unless the source is official or high_trust.
 */
const SENSITIVE_ENTITIES: ReadonlySet<string> = new Set([
  "injury",
  "lineup",
  "result",
]);

// ── Main assessment function ──────────────────────────────────────────────────

export interface AssessmentInput {
  readonly sourceId:   string;
  /** ISO-8601 timestamp when the data was observed. */
  readonly observedAt: string;
  /** Entity type being assessed: "match", "injury", "odds", etc. */
  readonly entityType: string;
  /**
   * Caller-supplied confidence override [0-100].
   * Defaults to the source's baseScore if omitted.
   */
  readonly callerConfidence?: number;
}

export function assessReliability(input: AssessmentInput): ReliabilityAssessment {
  const source = getSource(input.sourceId);

  // ── Age ──
  const observedMs = Date.parse(input.observedAt);
  const nowMs      = Date.now();
  const ageHours   = Number.isNaN(observedMs)
    ? 999
    : Math.max(0, (nowMs - observedMs) / 3_600_000);

  // ── Score ──
  const base      = input.callerConfidence ?? source.baseScore;
  const penalty   = stalenessPenalty(ageHours);
  const adjusted  = Math.max(0, Math.min(100, Math.round(base - penalty)));

  // ── Flags ──
  const canImpact = CAN_IMPACT_DIRECTLY.has(source.tier) && adjusted >= 40;

  const requiresConfirmation =
    source.tier === "low_trust"  ||
    source.tier === "rumor"      ||
    (source.tier === "medium_trust" && SENSITIVE_ENTITIES.has(input.entityType)) ||
    adjusted < 35;

  // ── Reasoning ──
  const agePart = ageHours < 1
    ? "dato reciente"
    : ageHours < 24
      ? `${Math.round(ageHours)}h de antigüedad`
      : `${Math.round(ageHours / 24)}d de antigüedad`;

  const confirmPart = requiresConfirmation
    ? "Requiere confirmación manual antes de impactar predicciones."
    : "Puede incorporarse directamente al motor.";

  const reasoning =
    `${source.name} (${source.tier}) · Score ${adjusted}/100 · ${agePart}. ${confirmPart}`;

  return {
    sourceId:             source.id,
    sourceName:           source.name,
    tier:                 source.tier,
    reliabilityScore:     adjusted,
    canImpactPrediction:  canImpact,
    requiresConfirmation,
    dataAgeHours:         Math.round(ageHours * 10) / 10,
    reasoning,
  };
}

// ── Convenience helpers ───────────────────────────────────────────────────────

/**
 * Quick check: is this source tier + entity combination safe to ingest
 * without manual review?
 */
export function isSafeToIngest(sourceId: string, entityType: string): boolean {
  const source = getSource(sourceId);
  if (source.tier === "low_trust" || source.tier === "rumor") return false;
  if (source.tier === "medium_trust" && SENSITIVE_ENTITIES.has(entityType)) return false;
  return true;
}

/** Returns the label for a tier in Spanish. */
export function tierLabel(tier: SourceTier): string {
  const labels: Record<SourceTier, string> = {
    official:     "Oficial",
    high_trust:   "Alta confianza",
    medium_trust: "Confianza media",
    low_trust:    "Baja confianza",
    rumor:        "Rumor",
  };
  return labels[tier];
}

/** Color token for a tier (maps to gv-* CSS variables). */
export function tierColor(tier: SourceTier): string {
  const colors: Record<SourceTier, string> = {
    official:     "var(--gv-emerald)",
    high_trust:   "var(--gv-blue)",
    medium_trust: "var(--gv-gold)",
    low_trust:    "var(--gv-red)",
    rumor:        "rgba(248,113,113,0.5)",
  };
  return colors[tier];
}
