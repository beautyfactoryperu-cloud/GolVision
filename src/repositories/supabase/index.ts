/**
 * Golvisión · Supabase Repository Implementations — barrel + singleton
 *
 * Exports `supabaseRepositories` — the full `Repositories` set backed by Supabase.
 * Swap the provider in src/repositories/provider.ts to activate.
 */

import { SupabaseMatchRepository }           from "./SupabaseMatchRepository";
import { SupabaseOddsRepository }            from "./SupabaseOddsRepository";
import { SupabasePredictionErrorRepository } from "./SupabasePredictionErrorRepository";
import { SupabaseInjuryNewsRepository }      from "./SupabaseInjuryNewsRepository";
import { SupabaseTacticalNotesRepository }   from "./SupabaseTacticalNotesRepository";
import { SupabaseAuditLogRepository }        from "./SupabaseAuditLogRepository";
import type { Repositories }                 from "../interfaces";

export const supabaseRepositories: Repositories = {
  matches:          new SupabaseMatchRepository(),
  odds:             new SupabaseOddsRepository(),
  predictionErrors: new SupabasePredictionErrorRepository(),
  injuryNews:       new SupabaseInjuryNewsRepository(),
  tacticalNotes:    new SupabaseTacticalNotesRepository(),
  auditLog:         new SupabaseAuditLogRepository(),
};

export { SupabaseMatchRepository };
export { SupabaseOddsRepository };
export { SupabasePredictionErrorRepository };
export { SupabaseInjuryNewsRepository };
export { SupabaseTacticalNotesRepository };
export { SupabaseAuditLogRepository };
