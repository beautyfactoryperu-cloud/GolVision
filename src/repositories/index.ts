/**
 * Golvisión · Repositories — public barrel
 *
 * The only import path the rest of the application should use:
 *
 *   import { repositories } from "@/src/repositories";
 *
 * To type-annotate a function parameter with one specific repository:
 *
 *   import type { RepositoryOf } from "@/src/repositories";
 *   function run(repo: RepositoryOf<"matches">) { ... }
 */

export { repositories, type RepositoryOf } from "./provider";
export * from "./interfaces";

// Re-export local classes for direct access when needed (e.g. tests).
export { localRepositories } from "./local";
