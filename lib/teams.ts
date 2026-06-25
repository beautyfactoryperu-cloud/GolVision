import {
  ALL_TEAMS,
  TEAM_BY_ID,
  getTeamByCode as getTeamByCodeFromData,
  getTeamById as getTeamByIdFromData,
} from "@/src/data/worldCupGroups";
import type { Team, TeamId } from "@/types";

export function getAllTeams(): readonly Team[] {
  return ALL_TEAMS;
}

export function getTeamById(id: TeamId): Team | undefined {
  return getTeamByIdFromData(id) ?? TEAM_BY_ID.get(id);
}

export function getTeamByCode(code: string): Team | undefined {
  return getTeamByCodeFromData(code);
}

export function getTeamsByGroup(group: Team["group"]): readonly Team[] {
  return ALL_TEAMS.filter((team) => team.group === group);
}
