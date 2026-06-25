/**
 * ─────────────────────────────────────────────────────────────────────────────
 * Golvisión · Audit Log — Types
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * An AuditEvent is an immutable, append-only record of a data change.
 * It captures WHAT changed, WHO changed it, WHERE it came from, and
 * HOW MUCH we trust the change.
 *
 * When Supabase is connected, these events will be persisted to an
 * `audit_log` table. Until then they live in memory.
 * ─────────────────────────────────────────────────────────────────────────────
 */

import type { SourceTier } from "@/src/intelligence/sourceReliability/types";

// ── Entity types tracked by the audit log ────────────────────────────────────

export type AuditEntityType =
  | "match"
  | "odds"
  | "result"
  | "injury"
  | "lineup"
  | "tactical_note"
  | "prediction_error"
  | "player"
  | "team"
  | "news";

// ── Action types ──────────────────────────────────────────────────────────────

export type AuditAction = "create" | "update" | "delete";

// ── Expected impact on predictions ───────────────────────────────────────────

export type AuditImpact = "none" | "low" | "medium" | "high" | "critical";

// ── Core event ────────────────────────────────────────────────────────────────

export interface AuditEvent {
  /** Unique event identifier. */
  readonly id: string;

  /** ISO-8601 timestamp of when the change was recorded. */
  readonly timestamp: string;

  /** What kind of entity was affected. */
  readonly entityType: AuditEntityType;

  /** Machine ID of the affected entity (matchId, playerId, etc.). */
  readonly entityId: string;

  /** Human-readable label for display (e.g. "Brasil vs Escocia"). */
  readonly entityLabel: string;

  /** What was done to the entity. */
  readonly action: AuditAction;

  /**
   * Snapshot of the value BEFORE the change.
   * null for create events (no prior state).
   * Stored as plain JSON — not typed to allow arbitrary entity shapes.
   */
  readonly previousValue: unknown | null;

  /**
   * Snapshot of the value AFTER the change (the new state).
   * Stored as plain JSON.
   */
  readonly newValue: unknown;

  /** The source that produced this datum. */
  readonly sourceId: string;
  readonly sourceName: string;
  readonly sourceTier: SourceTier;

  /** Adjusted reliability score [0–100] at the time of the event. */
  readonly reliabilityScore: number;

  /** Expected prediction impact of this change. */
  readonly expectedImpact: AuditImpact;

  /**
   * True if a human analyst should review and confirm this change
   * before it feeds the prediction engine.
   */
  readonly requiresConfirmation: boolean;

  /** null = unconfirmed; string = analyst who confirmed it. */
  readonly confirmedBy: string | null;
  readonly confirmedAt: string | null;

  /** Optional free-text note attached to this event. */
  readonly notes: string | null;
}

// ── Query filters ─────────────────────────────────────────────────────────────

export interface AuditQueryOptions {
  readonly entityType?:  AuditEntityType;
  readonly entityId?:    string;
  readonly sourceId?:    string;
  readonly action?:      AuditAction;
  readonly impact?:      AuditImpact;
  readonly onlyPending?: boolean;   // requiresConfirmation && !confirmedBy
  readonly limit?:       number;
  readonly since?:       string;    // ISO-8601 lower bound on timestamp
}

// ── Stats snapshot ────────────────────────────────────────────────────────────

export interface AuditStats {
  readonly totalEvents:       number;
  readonly pendingConfirmation: number;
  readonly byEntityType:      Readonly<Record<AuditEntityType, number>>;
  readonly byImpact:          Readonly<Record<AuditImpact, number>>;
  readonly lastEventAt:       string | null;
}
