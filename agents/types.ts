import type { MatchId } from "@/types";

export type AgentRole =
  | "scout"
  | "analyst"
  | "predictor"
  | "memory_keeper"
  | "betting_advisor";

export type AgentStatus = "idle" | "running" | "completed" | "failed";

export interface AgentContext {
  readonly matchId: MatchId | null;
  readonly tournamentPhase: string;
  readonly lessonsLearned: readonly string[];
}

export interface AgentDefinition {
  readonly id: string;
  readonly name: string;
  readonly role: AgentRole;
  readonly description: string;
  readonly enabled: boolean;
}

/** Placeholder para futuros agentes autónomos del sistema. */
export const AGENT_REGISTRY: readonly AgentDefinition[] = [
  {
    id: "agent-scout",
    name: "Scout Agent",
    role: "scout",
    description: "Recopila datos de plantillas, lesiones y alineaciones.",
    enabled: false,
  },
  {
    id: "agent-analyst",
    name: "Analyst Agent",
    role: "analyst",
    description: "Genera análisis táctico pre-partido.",
    enabled: false,
  },
  {
    id: "agent-predictor",
    name: "Predictor Agent",
    role: "predictor",
    description: "Produce predicciones con explicación.",
    enabled: false,
  },
  {
    id: "agent-memory",
    name: "Memory Keeper",
    role: "memory_keeper",
    description: "Registra errores y consolida lecciones aprendidas.",
    enabled: false,
  },
  {
    id: "agent-betting",
    name: "Betting Advisor",
    role: "betting_advisor",
    description: "Traduce predicciones en recomendaciones de valor.",
    enabled: false,
  },
] as const;

export function getEnabledAgents(): readonly AgentDefinition[] {
  return AGENT_REGISTRY.filter((agent) => agent.enabled);
}
