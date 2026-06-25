import type { Lineup } from "@/types";
import { isoDateTime, lineupId, matchId, playerId, teamId } from "@/types";

const NOW = isoDateTime("2026-06-01T00:00:00.000Z");

export const LINEUPS: readonly Lineup[] = [
  {
    id: lineupId("lineup-bra-sco-bra"),
    matchId: matchId("match-bra-sco"),
    teamId: teamId("team-bra"),
    formation: "4-2-3-1",
    players: [
      { playerId: playerId("player-bra-1"), jerseyNumber: 1, isSubstitute: false },
      { playerId: playerId("player-bra-2"), jerseyNumber: 4, isSubstitute: false },
      { playerId: playerId("player-bra-4"), jerseyNumber: 7, isSubstitute: false },
      { playerId: playerId("player-bra-3"), jerseyNumber: 10, isSubstitute: false },
    ],
    isConfirmed: false,
    announcedAt: null,
    createdAt: NOW,
  },
  {
    id: lineupId("lineup-bra-sco-sco"),
    matchId: matchId("match-bra-sco"),
    teamId: teamId("team-sco"),
    formation: "5-3-2",
    players: [
      { playerId: playerId("player-sco-1"), jerseyNumber: 1, isSubstitute: false },
      { playerId: playerId("player-sco-2"), jerseyNumber: 3, isSubstitute: false },
      { playerId: playerId("player-sco-3"), jerseyNumber: 8, isSubstitute: false },
      { playerId: playerId("player-sco-4"), jerseyNumber: 9, isSubstitute: false },
    ],
    isConfirmed: false,
    announcedAt: null,
    createdAt: NOW,
  },
] as const;
