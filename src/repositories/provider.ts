/**
 * ─────────────────────────────────────────────────────────────────────────────
 * Golvisión · Repository Provider
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * The single point in the codebase where the storage backend is selected.
 *
 * ┌─────────────────────────────────────────────────────────────────────┐
 * │  Switch backends with ONE env var:                                   │
 * │                                                                     │
 * │  Local (default, in-memory):                                        │
 * │    NEXT_PUBLIC_USE_SUPABASE=false   (or unset)                      │
 * │                                                                     │
 * │  Supabase (real DB):                                                │
 * │    NEXT_PUBLIC_USE_SUPABASE=true                                    │
 * │    NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co                 │
 * │    NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...                             │
 * │    SUPABASE_SERVICE_ROLE_KEY=eyJ...                                 │
 * │                                                                     │
 * │  Nothing else in the app needs to change.                           │
 * └─────────────────────────────────────────────────────────────────────┘
 *
 * ─────────────────────────────────────────────────────────────────────────────
 */

import type { Repositories } from "./interfaces";
import { localRepositories }     from "./local";
import { supabaseRepositories }  from "./supabase";

const useSupabase =
  process.env.NEXT_PUBLIC_USE_SUPABASE === "true";

/**
 * The active repository set used by the entire application.
 *
 * All application code (server actions, lib functions, route handlers)
 * should import `repositories` from `@/src/repositories` — never from
 * individual store files or repository implementations directly.
 */
export const repositories: Repositories = useSupabase
  ? supabaseRepositories
  : localRepositories;

/**
 * Type helper: extracts a single repository type for type annotations.
 *
 * @example
 * function doSomething(repo: RepositoryOf<"matches">) { ... }
 */
export type RepositoryOf<K extends keyof Repositories> = Repositories[K];

/**
 * Exported for diagnostic/logging purposes.
 */
export const activeBackend = useSupabase ? "supabase" : "local" as const;
