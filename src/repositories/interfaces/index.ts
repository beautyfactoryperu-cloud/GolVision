/**
 * Golvisión · Repository Interfaces — public barrel
 *
 * Import from `@/src/repositories/interfaces` to get the six contracts
 * and the composite `Repositories` type.
 */

export * from "./MatchRepository";
export * from "./OddsRepository";
export * from "./PredictionErrorRepository";
export * from "./InjuryNewsRepository";
export * from "./TacticalNotesRepository";
export * from "./AuditLogRepository";

// ── Composite ─────────────────────────────────────────────────────────────────

import type { MatchRepository }            from "./MatchRepository";
import type { OddsRepository }             from "./OddsRepository";
import type { PredictionErrorRepository }  from "./PredictionErrorRepository";
import type { InjuryNewsRepository }       from "./InjuryNewsRepository";
import type { TacticalNotesRepository }    from "./TacticalNotesRepository";
import type { AuditLogRepository }         from "./AuditLogRepository";

/**
 * The full set of repositories.
 * The provider (src/repositories/provider.ts) returns an instance of this.
 * Swap the provider to change all storage implementations at once.
 */
export interface Repositories {
  readonly matches:          MatchRepository;
  readonly odds:             OddsRepository;
  readonly predictionErrors: PredictionErrorRepository;
  readonly injuryNews:       InjuryNewsRepository;
  readonly tacticalNotes:    TacticalNotesRepository;
  readonly auditLog:         AuditLogRepository;
}
