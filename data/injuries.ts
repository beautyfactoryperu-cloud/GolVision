import type { Injury } from "@/types";
import { injuryId, isoDateTime, playerId, teamId } from "@/types";

const NOW = isoDateTime("2026-06-01T00:00:00.000Z");

export const INJURIES: readonly Injury[] = [
  {
    id: injuryId("injury-sco-1"),
    playerId: playerId("player-sco-2"),
    teamId: teamId("team-sco"),
    type: "Musculatura posterior del muslo",
    severity: "moderate",
    status: "doubtful",
    expectedReturn: isoDateTime("2026-06-11T00:00:00.000Z"),
    description: "Robertson entrena parcialmente; decisión final 24h antes del partido.",
    reportedAt: NOW,
    updatedAt: NOW,
  },
  {
    id: injuryId("injury-hti-1"),
    playerId: playerId("player-hti-3"),
    teamId: teamId("team-hti"),
    type: "Esguince de tobillo",
    severity: "minor",
    status: "recovering",
    expectedReturn: isoDateTime("2026-06-10T00:00:00.000Z"),
    description: "Alceus debería estar disponible para el debut ante Marruecos.",
    reportedAt: NOW,
    updatedAt: NOW,
  },
] as const;

export const INJURIES_BY_TEAM = new Map(
  INJURIES.reduce(
    (acc, injury) => {
      const list = acc.get(injury.teamId) ?? [];
      list.push(injury);
      acc.set(injury.teamId, list);
      return acc;
    },
    new Map<string, Injury[]>(),
  ),
);
