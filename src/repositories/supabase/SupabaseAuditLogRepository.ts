/**
 * SupabaseAuditLogRepository
 * Implements AuditLogRepository against the `audit_events` table.
 *
 * Audit events are append-only — UPDATE is limited to confirming an event.
 * DELETE is never permitted.
 */
import type { AuditEvent, AuditEntityType, AuditImpact, AuditQueryOptions, AuditStats } from "@/src/audit/types";
import type { SourceTier } from "@/src/intelligence/sourceReliability/types";
import type { LogAuditEventInput } from "@/src/audit/auditStore";
import type { AuditLogRepository } from "../interfaces/AuditLogRepository";
import { getServerClient } from "@/src/lib/supabase/server";
import type { AuditEventRow } from "./rows";

function rowToEvent(row: AuditEventRow): AuditEvent {
  return {
    id:                    row.id,
    timestamp:             row.timestamp,
    entityType:            row.entity_type    as AuditEntityType,
    entityId:              row.entity_id,
    entityLabel:           row.entity_label,
    action:                row.action         as AuditEvent["action"],
    previousValue:         row.previous_value,
    newValue:              row.new_value,
    sourceId:              row.source_id,
    sourceName:            row.source_name,
    sourceTier:            row.source_tier    as SourceTier,
    reliabilityScore:      row.reliability_score,
    expectedImpact:        row.expected_impact as AuditImpact,
    requiresConfirmation:  row.requires_confirmation,
    confirmedBy:           row.confirmed_by,
    confirmedAt:           row.confirmed_at,
    notes:                 row.notes,
  };
}

const ALL_ENTITY_TYPES: readonly AuditEntityType[] = [
  "match","odds","result","injury","lineup","tactical_note",
  "prediction_error","player","team","news",
];
const ALL_IMPACTS: readonly AuditImpact[] = [
  "none","low","medium","high","critical",
];

export class SupabaseAuditLogRepository implements AuditLogRepository {
  private get db() { return getServerClient(); }

  async list(opts: AuditQueryOptions = {}): Promise<readonly AuditEvent[]> {
    let query = this.db
      .from("audit_events")
      .select("*")
      .order("timestamp", { ascending: false });

    if (opts.entityType)  query = query.eq("entity_type",    opts.entityType);
    if (opts.entityId)    query = query.eq("entity_id",      opts.entityId);
    if (opts.sourceId)    query = query.eq("source_id",      opts.sourceId);
    if (opts.action)      query = query.eq("action",         opts.action);
    if (opts.impact)      query = query.eq("expected_impact", opts.impact);
    if (opts.onlyPending) {
      query = query
        .eq("requires_confirmation", true)
        .is("confirmed_by", null);
    }
    if (opts.since) query = query.gte("timestamp", opts.since);
    if (opts.limit) query = query.limit(opts.limit);

    const { data, error } = await query;
    if (error) throw new Error(`SupabaseAuditLogRepository.list: ${error.message}`);
    return (data as AuditEventRow[]).map(rowToEvent);
  }

  async getById(id: string): Promise<AuditEvent | null> {
    const { data, error } = await this.db
      .from("audit_events")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (error) throw new Error(`SupabaseAuditLogRepository.getById: ${error.message}`);
    return data ? rowToEvent(data as AuditEventRow) : null;
  }

  async create(input: LogAuditEventInput): Promise<AuditEvent> {
    const id  = `audit-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const now = new Date().toISOString();

    const row: Omit<AuditEventRow, "created_at"> = {
      id,
      timestamp:             now,
      entity_type:           input.entityType,
      entity_id:             input.entityId,
      entity_label:          input.entityLabel,
      action:                input.action,
      previous_value:        input.previousValue ?? null,
      new_value:             input.newValue,
      source_id:             input.sourceId,
      source_name:           input.sourceName,
      source_tier:           input.sourceTier,
      reliability_score:     input.reliabilityScore,
      expected_impact:       input.expectedImpact,
      requires_confirmation: input.requiresConfirmation,
      confirmed_by:          null,
      confirmed_at:          null,
      notes:                 input.notes ?? null,
    };

    const { data, error } = await this.db
      .from("audit_events")
      .insert(row)
      .select()
      .single();
    if (error) throw new Error(`SupabaseAuditLogRepository.create: ${error.message}`);
    return rowToEvent(data as AuditEventRow);
  }

  async confirm(id: string, confirmedBy: string): Promise<AuditEvent | null> {
    const { data, error } = await this.db
      .from("audit_events")
      .update({
        confirmed_by: confirmedBy,
        confirmed_at: new Date().toISOString(),
      })
      .eq("id", id)
      .is("confirmed_by", null)  // Only confirm once
      .select()
      .maybeSingle();
    if (error) throw new Error(`SupabaseAuditLogRepository.confirm: ${error.message}`);
    return data ? rowToEvent(data as AuditEventRow) : null;
  }

  async getPending(): Promise<readonly AuditEvent[]> {
    return this.list({ onlyPending: true });
  }

  async getStats(): Promise<AuditStats> {
    const events = await this.list({ limit: 5000 });
    const pending = events.filter((e) => e.requiresConfirmation && !e.confirmedBy);

    const byEntityType = Object.fromEntries(
      ALL_ENTITY_TYPES.map((t) => [t, events.filter((e) => e.entityType === t).length]),
    ) as Record<AuditEntityType, number>;

    const byImpact = Object.fromEntries(
      ALL_IMPACTS.map((i) => [i, events.filter((e) => e.expectedImpact === i).length]),
    ) as Record<AuditImpact, number>;

    return {
      totalEvents:          events.length,
      pendingConfirmation:  pending.length,
      byEntityType,
      byImpact,
      lastEventAt:          events[0]?.timestamp ?? null,
    };
  }
}
