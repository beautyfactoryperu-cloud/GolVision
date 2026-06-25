import type { AuditEvent, AuditQueryOptions, AuditStats } from "@/src/audit/types";
import type { LogAuditEventInput } from "@/src/audit/auditStore";

/**
 * AuditLogRepository — contract for immutable audit event storage.
 *
 * Audit events are append-only: update() only allows confirming an event
 * (adding confirmedBy / confirmedAt). Events cannot be deleted or modified.
 */
export interface AuditLogRepository {
  /** Return events, newest first, with optional filtering. */
  list(opts?: AuditQueryOptions): Promise<readonly AuditEvent[]>;

  getById(id: string): Promise<AuditEvent | null>;

  /**
   * Append a new audit event.
   * The repository assigns id and timestamp.
   */
  create(input: LogAuditEventInput): Promise<AuditEvent>;

  /**
   * Mark an event as manually confirmed.
   * This is the only permitted "update" for audit events.
   */
  confirm(id: string, confirmedBy: string): Promise<AuditEvent | null>;

  /**
   * No general update/delete — audit events are immutable.
   * Defined here to satisfy the "CRUD" contract with a clear semantic.
   */
  update?: never;
  delete?: never;

  /** Return all events that require confirmation and haven't been confirmed. */
  getPending(): Promise<readonly AuditEvent[]>;

  /** Return aggregate statistics about the audit log. */
  getStats(): Promise<AuditStats>;
}
