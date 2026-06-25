/**
 * ─────────────────────────────────────────────────────────────────────────────
 * Golvisión · Audit Log — In-Memory Store
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * Append-only ring buffer (max 500 events). When Supabase is wired in,
 * `logAuditEvent` will also write to the `audit_log` table — the in-memory
 * copy stays as a fast read-side cache.
 * ─────────────────────────────────────────────────────────────────────────────
 */

import type {
  AuditAction,
  AuditEntityType,
  AuditEvent,
  AuditImpact,
  AuditQueryOptions,
  AuditStats,
} from "./types";
import type { SourceTier } from "@/src/intelligence/sourceReliability/types";

// ── Internal state ────────────────────────────────────────────────────────────

const MAX_EVENTS = 500;
let counter = 0;
const events: AuditEvent[] = [];

// ── ID factory ────────────────────────────────────────────────────────────────

function nextAuditId(): string {
  counter += 1;
  return `audit-${Date.now()}-${counter}`;
}

// ── Write ─────────────────────────────────────────────────────────────────────

export interface LogAuditEventInput {
  readonly entityType:           AuditEntityType;
  readonly entityId:             string;
  readonly entityLabel:          string;
  readonly action:               AuditAction;
  readonly previousValue?:       unknown;
  readonly newValue:             unknown;
  readonly sourceId:             string;
  readonly sourceName:           string;
  readonly sourceTier:           SourceTier;
  readonly reliabilityScore:     number;
  readonly expectedImpact:       AuditImpact;
  readonly requiresConfirmation: boolean;
  readonly notes?:               string;
}

export function logAuditEvent(input: LogAuditEventInput): AuditEvent {
  const event: AuditEvent = {
    id:                    nextAuditId(),
    timestamp:             new Date().toISOString(),
    entityType:            input.entityType,
    entityId:              input.entityId,
    entityLabel:           input.entityLabel,
    action:                input.action,
    previousValue:         input.previousValue ?? null,
    newValue:              input.newValue,
    sourceId:              input.sourceId,
    sourceName:            input.sourceName,
    sourceTier:            input.sourceTier,
    reliabilityScore:      input.reliabilityScore,
    expectedImpact:        input.expectedImpact,
    requiresConfirmation:  input.requiresConfirmation,
    confirmedBy:           null,
    confirmedAt:           null,
    notes:                 input.notes ?? null,
  };

  events.unshift(event);
  if (events.length > MAX_EVENTS) events.splice(MAX_EVENTS);

  return event;
}

// ── Confirm ───────────────────────────────────────────────────────────────────

/**
 * Mark an event as manually confirmed.
 * Returns the updated event or null if not found.
 */
export function confirmAuditEvent(
  id: string,
  confirmedBy: string,
): AuditEvent | null {
  const idx = events.findIndex((e) => e.id === id);
  if (idx === -1) return null;

  const updated: AuditEvent = {
    ...events[idx],
    confirmedBy,
    confirmedAt: new Date().toISOString(),
  };
  events[idx] = updated;
  return updated;
}

// ── Query ─────────────────────────────────────────────────────────────────────

export function queryAuditLog(opts: AuditQueryOptions = {}): readonly AuditEvent[] {
  let result = events as readonly AuditEvent[];

  if (opts.entityType)  result = result.filter((e) => e.entityType === opts.entityType);
  if (opts.entityId)    result = result.filter((e) => e.entityId   === opts.entityId);
  if (opts.sourceId)    result = result.filter((e) => e.sourceId   === opts.sourceId);
  if (opts.action)      result = result.filter((e) => e.action     === opts.action);
  if (opts.impact)      result = result.filter((e) => e.expectedImpact === opts.impact);
  if (opts.onlyPending) result = result.filter((e) => e.requiresConfirmation && !e.confirmedBy);
  if (opts.since) {
    const since = Date.parse(opts.since);
    result = result.filter((e) => Date.parse(e.timestamp) >= since);
  }

  const limit = opts.limit ?? MAX_EVENTS;
  return result.slice(0, limit);
}

export function getAuditEvent(id: string): AuditEvent | undefined {
  return events.find((e) => e.id === id);
}

export function getRecentAuditEvents(limit = 20): readonly AuditEvent[] {
  return events.slice(0, limit);
}

export function getPendingConfirmations(): readonly AuditEvent[] {
  return events.filter((e) => e.requiresConfirmation && !e.confirmedBy);
}

// ── Stats ─────────────────────────────────────────────────────────────────────

const ALL_ENTITY_TYPES: readonly AuditEntityType[] = [
  "match","odds","result","injury","lineup","tactical_note",
  "prediction_error","player","team","news",
];
const ALL_IMPACTS: readonly AuditImpact[] = [
  "none","low","medium","high","critical",
];

export function getAuditStats(): AuditStats {
  const byEntityType = Object.fromEntries(
    ALL_ENTITY_TYPES.map((t) => [t, events.filter((e) => e.entityType === t).length]),
  ) as Record<AuditEntityType, number>;

  const byImpact = Object.fromEntries(
    ALL_IMPACTS.map((i) => [i, events.filter((e) => e.expectedImpact === i).length]),
  ) as Record<AuditImpact, number>;

  return {
    totalEvents:         events.length,
    pendingConfirmation: getPendingConfirmations().length,
    byEntityType,
    byImpact,
    lastEventAt:         events[0]?.timestamp ?? null,
  };
}

export function getAuditEventCount(): number {
  return events.length;
}
