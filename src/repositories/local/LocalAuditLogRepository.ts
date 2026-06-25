/**
 * LocalAuditLogRepository
 * Wraps auditStore (src/audit/).
 */
import type { AuditEvent, AuditQueryOptions, AuditStats } from "@/src/audit/types";
import type { LogAuditEventInput } from "@/src/audit/auditStore";
import type { AuditLogRepository } from "../interfaces/AuditLogRepository";
import {
  confirmAuditEvent,
  getAuditEvent,
  getAuditStats,
  getPendingConfirmations,
  logAuditEvent,
  queryAuditLog,
} from "@/src/audit/auditStore";

export class LocalAuditLogRepository implements AuditLogRepository {
  async list(opts?: AuditQueryOptions): Promise<readonly AuditEvent[]> {
    return queryAuditLog(opts);
  }

  async getById(id: string): Promise<AuditEvent | null> {
    return getAuditEvent(id) ?? null;
  }

  async create(input: LogAuditEventInput): Promise<AuditEvent> {
    return logAuditEvent(input);
  }

  async confirm(id: string, confirmedBy: string): Promise<AuditEvent | null> {
    return confirmAuditEvent(id, confirmedBy);
  }

  async getPending(): Promise<readonly AuditEvent[]> {
    return getPendingConfirmations();
  }

  async getStats(): Promise<AuditStats> {
    return getAuditStats();
  }
}
