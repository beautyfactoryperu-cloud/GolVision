/**
 * Golvisión · Local Repository Implementations — barrel + singleton instances
 *
 * Exports pre-instantiated local (in-memory) repositories.
 * Import `localRepositories` when building the provider.
 */

import { LocalMatchRepository }           from "./LocalMatchRepository";
import { LocalOddsRepository }            from "./LocalOddsRepository";
import { LocalPredictionErrorRepository } from "./LocalPredictionErrorRepository";
import { LocalInjuryNewsRepository }      from "./LocalInjuryNewsRepository";
import { LocalTacticalNotesRepository }   from "./LocalTacticalNotesRepository";
import { LocalAuditLogRepository }        from "./LocalAuditLogRepository";
import type { Repositories }              from "../interfaces";

export const localRepositories: Repositories = {
  matches:          new LocalMatchRepository(),
  odds:             new LocalOddsRepository(),
  predictionErrors: new LocalPredictionErrorRepository(),
  injuryNews:       new LocalInjuryNewsRepository(),
  tacticalNotes:    new LocalTacticalNotesRepository(),
  auditLog:         new LocalAuditLogRepository(),
};

// Named exports for direct access when needed.
export { LocalMatchRepository };
export { LocalOddsRepository };
export { LocalPredictionErrorRepository };
export { LocalInjuryNewsRepository };
export { LocalTacticalNotesRepository };
export { LocalAuditLogRepository };
