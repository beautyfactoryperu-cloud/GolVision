/**
 * ─────────────────────────────────────────────────────────────────────────────
 * Golvisión · Audit Log — Action Helpers
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * One helper per manual-input action type.
 * Each helper calls `assessReliability` and then `logAuditEvent` with the
 * right context, so `actions.ts` only needs a single import and a one-liner.
 *
 * All helpers use "manual_admin" as the sourceId by default.
 * When real API sources are connected, a `sourceId` override can be passed.
 * ─────────────────────────────────────────────────────────────────────────────
 */

import { assessReliability } from "@/src/intelligence/sourceReliability/reliability";
import { getSource }         from "@/src/intelligence/sourceReliability/knownSources";
import { logAuditEvent }     from "./auditStore";
import type { AuditEvent, AuditImpact } from "./types";

const DEFAULT_SOURCE = "manual_admin";

function now(): string {
  return new Date().toISOString();
}

function resolveSource(sourceId = DEFAULT_SOURCE) {
  const source     = getSource(sourceId);
  const assessment = assessReliability({
    sourceId,
    observedAt: now(),
    entityType: "generic",
  });
  return { source, assessment };
}

// ── Match added ───────────────────────────────────────────────────────────────

export function auditMatchAdded(params: {
  matchId: string;
  label:   string;
  data:    unknown;
  sourceId?: string;
}): AuditEvent {
  const { source, assessment } = resolveSource(params.sourceId);
  return logAuditEvent({
    entityType:           "match",
    entityId:             params.matchId,
    entityLabel:          params.label,
    action:               "create",
    newValue:             params.data,
    sourceId:             source.id,
    sourceName:           source.name,
    sourceTier:           source.tier,
    reliabilityScore:     assessment.reliabilityScore,
    expectedImpact:       "medium",
    requiresConfirmation: assessment.requiresConfirmation,
    notes:                "Partido creado manualmente.",
  });
}

// ── Match edited ──────────────────────────────────────────────────────────────

export function auditMatchEdited(params: {
  matchId:       string;
  label:         string;
  previousValue: unknown;
  newValue:      unknown;
  sourceId?:     string;
}): AuditEvent {
  const { source, assessment } = resolveSource(params.sourceId);
  return logAuditEvent({
    entityType:           "match",
    entityId:             params.matchId,
    entityLabel:          params.label,
    action:               "update",
    previousValue:        params.previousValue,
    newValue:             params.newValue,
    sourceId:             source.id,
    sourceName:           source.name,
    sourceTier:           source.tier,
    reliabilityScore:     assessment.reliabilityScore,
    expectedImpact:       "low",
    requiresConfirmation: assessment.requiresConfirmation,
    notes:                "Partido editado manualmente.",
  });
}

// ── Odds added ────────────────────────────────────────────────────────────────

export function auditOddsAdded(params: {
  matchId:   string;
  label:     string;
  data:      unknown;
  sourceId?: string;
}): AuditEvent {
  const { source, assessment } = resolveSource(params.sourceId);
  return logAuditEvent({
    entityType:           "odds",
    entityId:             params.matchId,
    entityLabel:          `Cuotas · ${params.label}`,
    action:               "create",
    newValue:             params.data,
    sourceId:             source.id,
    sourceName:           source.name,
    sourceTier:           source.tier,
    reliabilityScore:     assessment.reliabilityScore,
    expectedImpact:       "high",
    requiresConfirmation: assessment.requiresConfirmation,
    notes:                "Cuotas registradas manualmente. Impactan cálculo de edge.",
  });
}

// ── Result added ──────────────────────────────────────────────────────────────

export function auditResultAdded(params: {
  matchId:          string;
  label:            string;
  homeGoals:        number;
  awayGoals:        number;
  predictionWasRight: boolean;
  sourceId?:        string;
}): AuditEvent {
  const { source, assessment } = resolveSource(params.sourceId);
  const impact: AuditImpact = params.predictionWasRight ? "low" : "high";
  return logAuditEvent({
    entityType:           "result",
    entityId:             params.matchId,
    entityLabel:          `Resultado · ${params.label}`,
    action:               "create",
    newValue:             { homeGoals: params.homeGoals, awayGoals: params.awayGoals },
    sourceId:             source.id,
    sourceName:           source.name,
    sourceTier:           source.tier,
    reliabilityScore:     assessment.reliabilityScore,
    expectedImpact:       impact,
    requiresConfirmation: false,  // results are always manually confirmed implicitly
    notes: params.predictionWasRight
      ? "Resultado correcto — predicción acertada."
      : "Resultado registrado — predicción fallida. Revisar memoria de errores.",
  });
}

// ── Prediction error added ────────────────────────────────────────────────────

export function auditPredictionErrorAdded(params: {
  matchId:   string;
  label:     string;
  data:      unknown;
  sourceId?: string;
}): AuditEvent {
  const { source, assessment } = resolveSource(params.sourceId);
  return logAuditEvent({
    entityType:           "prediction_error",
    entityId:             params.matchId,
    entityLabel:          `Error · ${params.label}`,
    action:               "create",
    newValue:             params.data,
    sourceId:             source.id,
    sourceName:           source.name,
    sourceTier:           source.tier,
    reliabilityScore:     assessment.reliabilityScore,
    expectedImpact:       "medium",
    requiresConfirmation: false,
    notes:                "Error de predicción registrado. Alimenta la memoria del motor IA.",
  });
}

// ── Injury / News added ───────────────────────────────────────────────────────

export function auditInjuryNewsAdded(params: {
  id:        string;
  label:     string;
  type:      "injury" | "news";
  data:      unknown;
  sourceId?: string;
}): AuditEvent {
  const { source, assessment } = resolveSource(params.sourceId);
  const isInjury = params.type === "injury";
  return logAuditEvent({
    entityType:           isInjury ? "injury" : "news",
    entityId:             params.id,
    entityLabel:          params.label,
    action:               "create",
    newValue:             params.data,
    sourceId:             source.id,
    sourceName:           source.name,
    sourceTier:           source.tier,
    reliabilityScore:     assessment.reliabilityScore,
    expectedImpact:       isInjury ? "high" : "medium",
    requiresConfirmation: assessment.requiresConfirmation,
    notes: isInjury
      ? "Lesión registrada manualmente. Verificar antes de impactar predicciones."
      : "Noticia registrada manualmente.",
  });
}

// ── Tactical note added ───────────────────────────────────────────────────────

export function auditTacticalNoteAdded(params: {
  noteId:    string;
  matchId:   string;
  label:     string;
  data:      unknown;
  sourceId?: string;
}): AuditEvent {
  const { source, assessment } = resolveSource(params.sourceId);
  return logAuditEvent({
    entityType:           "tactical_note",
    entityId:             params.noteId,
    entityLabel:          `Nota táctica · ${params.label}`,
    action:               "create",
    newValue:             params.data,
    sourceId:             source.id,
    sourceName:           source.name,
    sourceTier:           source.tier,
    reliabilityScore:     assessment.reliabilityScore,
    expectedImpact:       "low",
    requiresConfirmation: false,
    notes:                `Nota táctica para partido ${params.matchId}.`,
  });
}
