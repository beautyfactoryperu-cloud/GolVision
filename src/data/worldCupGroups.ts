import type { GroupStanding, Team, WorldCupGroup } from "@/types";
import { isoDateTime, teamId, type TeamId } from "@/types";

const NOW = isoDateTime("2026-06-01T00:00:00.000Z");

interface TeamSeed {
  readonly id: string;
  readonly name: string;
  readonly code: string;
  readonly flag: string;
  readonly ranking: number;
  readonly coach: string;
  readonly form: readonly ("W" | "D" | "L")[];
  readonly appearances: number;
  readonly bestFinish: string;
}

const TEAM_SEEDS: readonly TeamSeed[] = [
  { id: "team-sui", name: "Suiza", code: "SUI", flag: "🇨🇭", ranking: 19, coach: "Murat Yakin", form: ["W", "D", "W", "L", "W"], appearances: 13, bestFinish: "Cuartos de final (1954)" },
  { id: "team-can", name: "Canadá", code: "CAN", flag: "🇨🇦", ranking: 27, coach: "Jesse Marsch", form: ["W", "W", "D", "W", "L"], appearances: 3, bestFinish: "Fase de grupos" },
  { id: "team-sen", name: "Senegal", code: "SEN", flag: "🇸🇳", ranking: 17, coach: "Pape Thiaw", form: ["D", "W", "W", "L", "W"], appearances: 4, bestFinish: "Cuartos de final (2002)" },
  { id: "team-ncl", name: "Nueva Caledonia", code: "NCL", flag: "🇳🇨", ranking: 152, coach: "Didier Chamoleau", form: ["L", "D", "L", "W", "D"], appearances: 1, bestFinish: "Fase de grupos" },
  { id: "team-bih", name: "Bosnia", code: "BIH", flag: "🇧🇦", ranking: 61, coach: "Sergej Jakirović", form: ["D", "L", "W", "D", "W"], appearances: 2, bestFinish: "Fase de grupos" },
  { id: "team-qat", name: "Qatar", code: "QAT", flag: "🇶🇦", ranking: 35, coach: "Carlos Queiroz", form: ["L", "D", "W", "D", "L"], appearances: 2, bestFinish: "Fase de grupos" },
  { id: "team-fra", name: "Francia", code: "FRA", flag: "🇫🇷", ranking: 2, coach: "Didier Deschamps", form: ["W", "W", "D", "W", "W"], appearances: 17, bestFinish: "Campeón (1998, 2018)" },
  { id: "team-jam", name: "Jamaica", code: "JAM", flag: "🇯🇲", ranking: 55, coach: "Heimir Hallgrímsson", form: ["D", "W", "L", "D", "W"], appearances: 2, bestFinish: "Fase de grupos" },
  { id: "team-bra", name: "Brasil", code: "BRA", flag: "🇧🇷", ranking: 5, coach: "Dorival Júnior", form: ["W", "W", "D", "W", "W"], appearances: 23, bestFinish: "Campeón (5 veces)" },
  { id: "team-sco", name: "Escocia", code: "SCO", flag: "🏴󠁧󠁢󠁳󠁣󠁴󠁿", ranking: 36, coach: "Steve Clarke", form: ["D", "W", "L", "W", "D"], appearances: 9, bestFinish: "Fase de grupos" },
  { id: "team-mar", name: "Marruecos", code: "MAR", flag: "🇲🇦", ranking: 13, coach: "Walid Regragui", form: ["W", "D", "W", "W", "L"], appearances: 7, bestFinish: "Cuartos de final (2022)" },
  { id: "team-hti", name: "Haití", code: "HTI", flag: "🇭🇹", ranking: 87, coach: "Rodrigue Ménard", form: ["L", "D", "W", "L", "D"], appearances: 2, bestFinish: "Fase de grupos (1974)" },
  { id: "team-cze", name: "Chequia", code: "CZE", flag: "🇨🇿", ranking: 31, coach: "Ivan Hašek", form: ["W", "L", "D", "W", "D"], appearances: 2, bestFinish: "Cuartos de final (2006)" },
  { id: "team-mex", name: "México", code: "MEX", flag: "🇲🇽", ranking: 14, coach: "Javier Aguirre", form: ["D", "W", "W", "L", "W"], appearances: 18, bestFinish: "Cuartos de final (1970, 1986)" },
  { id: "team-esp", name: "España", code: "ESP", flag: "🇪🇸", ranking: 8, coach: "Luis de la Fuente", form: ["W", "W", "W", "D", "W"], appearances: 17, bestFinish: "Campeón (2010)" },
  { id: "team-ksa", name: "Arabia Saudita", code: "KSA", flag: "🇸🇦", ranking: 56, coach: "Roberto Mancini", form: ["L", "W", "D", "L", "W"], appearances: 7, bestFinish: "Octavos de final (1994)" },
  { id: "team-rsa", name: "Sudáfrica", code: "RSA", flag: "🇿🇦", ranking: 59, coach: "Hugo Broos", form: ["D", "L", "W", "D", "W"], appearances: 4, bestFinish: "Fase de grupos" },
  { id: "team-kor", name: "Corea del Sur", code: "KOR", flag: "🇰🇷", ranking: 23, coach: "Hong Myung-bo", form: ["W", "D", "W", "L", "D"], appearances: 12, bestFinish: "Cuarto puesto (2002)" },
  { id: "team-uru", name: "Uruguay", code: "URU", flag: "🇺🇾", ranking: 11, coach: "Marcelo Bielsa", form: ["W", "L", "W", "D", "W"], appearances: 15, bestFinish: "Campeón (2 veces)" },
  { id: "team-gha", name: "Ghana", code: "GHA", flag: "🇬🇭", ranking: 68, coach: "Otto Addo", form: ["L", "D", "W", "L", "D"], appearances: 5, bestFinish: "Cuartos de final (2010)" },
  { id: "team-ecu", name: "Ecuador", code: "ECU", flag: "🇪🇨", ranking: 29, coach: "Sebastián Beccacece", form: ["W", "D", "L", "W", "D"], appearances: 5, bestFinish: "Octavos de final (2006)" },
  { id: "team-ger", name: "Alemania", code: "GER", flag: "🇩🇪", ranking: 16, coach: "Julian Nagelsmann", form: ["W", "W", "L", "W", "D"], appearances: 21, bestFinish: "Campeón (4 veces)" },
  { id: "team-ukr", name: "Ucrania", code: "UKR", flag: "🇺🇦", ranking: 24, coach: "Serhiy Rebrov", form: ["D", "W", "W", "L", "W"], appearances: 2, bestFinish: "Cuartos de final (2006)" },
  { id: "team-nzl", name: "Nueva Zelanda", code: "NZL", flag: "🇳🇿", ranking: 94, coach: "Darije Kalezić", form: ["L", "D", "L", "W", "D"], appearances: 2, bestFinish: "Fase de grupos" },
  { id: "team-cuw", name: "Curazao", code: "CUW", flag: "🇨🇼", ranking: 88, coach: "Dick Advocaat", form: ["D", "L", "W", "D", "L"], appearances: 1, bestFinish: "Debut" },
  { id: "team-civ", name: "Costa de Marfil", code: "CIV", flag: "🇨🇮", ranking: 38, coach: "Emerse Fae", form: ["W", "D", "L", "W", "D"], appearances: 4, bestFinish: "Cuartos de final (2006)" },
  { id: "team-por", name: "Portugal", code: "POR", flag: "🇵🇹", ranking: 6, coach: "Roberto Martínez", form: ["W", "W", "D", "W", "L"], appearances: 9, bestFinish: "Tercer puesto (1966)" },
  { id: "team-uzb", name: "Uzbekistán", code: "UZB", flag: "🇺🇿", ranking: 62, coach: "Slavisa Jokanovic", form: ["W", "D", "L", "W", "D"], appearances: 1, bestFinish: "Debut" },
  { id: "team-tun", name: "Túnez", code: "TUN", flag: "🇹🇳", ranking: 40, coach: "Samuel Zaoui", form: ["D", "L", "W", "D", "L"], appearances: 7, bestFinish: "Fase de grupos" },
  { id: "team-ned", name: "Países Bajos", code: "NED", flag: "🇳🇱", ranking: 7, coach: "Ronald Koeman", form: ["W", "D", "W", "W", "L"], appearances: 11, bestFinish: "Subcampeón (3 veces)" },
  { id: "team-ita", name: "Italia", code: "ITA", flag: "🇮🇹", ranking: 9, coach: "Luciano Spalletti", form: ["D", "W", "W", "L", "W"], appearances: 19, bestFinish: "Campeón (4 veces)" },
  { id: "team-pan", name: "Panamá", code: "PAN", flag: "🇵🇦", ranking: 42, coach: "Thomas Christiansen", form: ["L", "D", "W", "L", "D"], appearances: 2, bestFinish: "Fase de grupos" },
  { id: "team-jpn", name: "Japón", code: "JPN", flag: "🇯🇵", ranking: 18, coach: "Hajime Moriyasu", form: ["W", "W", "D", "L", "W"], appearances: 8, bestFinish: "Octavos de final (2002, 2010, 2018, 2022)" },
  { id: "team-swe", name: "Suecia", code: "SWE", flag: "🇸🇪", ranking: 25, coach: "Jon Dahl Tomasson", form: ["D", "W", "L", "D", "W"], appearances: 13, bestFinish: "Subcampeón (1958)" },
  { id: "team-arg", name: "Argentina", code: "ARG", flag: "🇦🇷", ranking: 1, coach: "Lionel Scaloni", form: ["W", "W", "W", "D", "W"], appearances: 19, bestFinish: "Campeón (3 veces)" },
  { id: "team-bhr", name: "Baréin", code: "BHR", flag: "🇧🇭", ranking: 81, coach: "Miroslav Sulák", form: ["L", "D", "L", "W", "D"], appearances: 1, bestFinish: "Debut" },
  { id: "team-tur", name: "Turquía", code: "TUR", flag: "🇹🇷", ranking: 32, coach: "Vincenzo Montella", form: ["W", "L", "D", "W", "W"], appearances: 3, bestFinish: "Tercer puesto (2002)" },
  { id: "team-usa", name: "Estados Unidos", code: "USA", flag: "🇺🇸", ranking: 12, coach: "Mauricio Pochettino", form: ["W", "D", "W", "W", "L"], appearances: 12, bestFinish: "Tercer puesto (1930)" },
  { id: "team-eng", name: "Inglaterra", code: "ENG", flag: "🏴󠁧󠁢󠁥󠁮󠁧󠁿", ranking: 4, coach: "Gareth Southgate", form: ["W", "D", "W", "L", "W"], appearances: 17, bestFinish: "Campeón (1966)" },
  { id: "team-omn", name: "Omán", code: "OMN", flag: "🇴🇲", ranking: 76, coach: "Rashid Jaber", form: ["D", "L", "D", "W", "L"], appearances: 1, bestFinish: "Debut" },
  { id: "team-par", name: "Paraguay", code: "PAR", flag: "🇵🇾", ranking: 52, coach: "Gustavo Alfaro", form: ["D", "W", "L", "D", "W"], appearances: 9, bestFinish: "Cuartos de final (2010)" },
  { id: "team-aus", name: "Australia", code: "AUS", flag: "🇦🇺", ranking: 22, coach: "Graham Arnold", form: ["W", "L", "D", "W", "D"], appearances: 7, bestFinish: "Octavos de final (2006, 2022)" },
  { id: "team-bel", name: "Bélgica", code: "BEL", flag: "🇧🇪", ranking: 3, coach: "Domenico Tedesco", form: ["D", "W", "W", "L", "W"], appearances: 15, bestFinish: "Tercer puesto (2018)" },
  { id: "team-cmr", name: "Camerún", code: "CMR", flag: "🇨🇲", ranking: 48, coach: "Marc Brys", form: ["L", "W", "D", "L", "W"], appearances: 8, bestFinish: "Cuartos de final (1990)" },
  { id: "team-col", name: "Colombia", code: "COL", flag: "🇨🇴", ranking: 15, coach: "Néstor Lorenzo", form: ["W", "W", "D", "W", "L"], appearances: 7, bestFinish: "Cuartos de final (2014)" },
  { id: "team-cro", name: "Croacia", code: "CRO", flag: "🇭🇷", ranking: 10, coach: "Zlatko Dalić", form: ["D", "W", "W", "D", "L"], appearances: 7, bestFinish: "Subcampeón (2018)" },
  { id: "team-nor", name: "Noruega", code: "NOR", flag: "🇳🇴", ranking: 46, coach: "Ståle Solbakken", form: ["W", "W", "L", "W", "D"], appearances: 4, bestFinish: "Octavos de final (1998)" },
  { id: "team-jor", name: "Jordania", code: "JOR", flag: "🇯🇴", ranking: 70, coach: "Hussein Ammouta", form: ["D", "L", "W", "D", "L"], appearances: 1, bestFinish: "Debut" },
] as const;

export const GROUP_ASSIGNMENTS: Readonly<Record<WorldCupGroup, readonly string[]>> = {
  A: ["team-sui", "team-can", "team-sen", "team-ncl"],
  B: ["team-bih", "team-qat", "team-fra", "team-jam"],
  C: ["team-bra", "team-sco", "team-mar", "team-hti"],
  D: ["team-cze", "team-mex", "team-esp", "team-ksa"],
  E: ["team-rsa", "team-kor", "team-uru", "team-gha"],
  F: ["team-ecu", "team-ger", "team-ukr", "team-nzl"],
  G: ["team-cuw", "team-civ", "team-por", "team-uzb"],
  H: ["team-tun", "team-ned", "team-ita", "team-pan"],
  I: ["team-jpn", "team-swe", "team-arg", "team-bhr"],
  J: ["team-tur", "team-usa", "team-eng", "team-omn"],
  K: ["team-par", "team-aus", "team-bel", "team-cmr"],
  L: ["team-col", "team-cro", "team-nor", "team-jor"],
};

function seedToTeam(seed: TeamSeed, group: WorldCupGroup): Team {
  return {
    id: teamId(seed.id),
    name: seed.name,
    shortName: seed.name,
    code: seed.code,
    fifaRanking: seed.ranking,
    group,
    coach: seed.coach,
    flagEmoji: seed.flag,
    form: seed.form,
    worldCupAppearances: seed.appearances,
    bestFinish: seed.bestFinish,
    createdAt: NOW,
  };
}

const SEED_BY_ID = new Map(TEAM_SEEDS.map((s) => [s.id, s]));

export const ALL_TEAMS: readonly Team[] = (
  Object.entries(GROUP_ASSIGNMENTS) as [WorldCupGroup, readonly string[]][]
).flatMap(([group, ids]) =>
  ids.map((id) => {
    const seed = SEED_BY_ID.get(id);
    if (!seed) throw new Error(`Unknown team id: ${id}`);
    return seedToTeam(seed, group);
  }),
);

export const TEAM_BY_ID = new Map(ALL_TEAMS.map((t) => [t.id, t]));
export const TEAM_BY_CODE = new Map(ALL_TEAMS.map((t) => [t.code, t]));

/** Tabla actual del torneo (jornada 1 — sin partidos jugados aún). */
const BASE_STANDINGS: Readonly<Record<TeamId, GroupStanding>> = Object.fromEntries(
  ALL_TEAMS.map((t) => [
    t.id,
    {
      teamId: t.id,
      played: 0,
      points: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      goalDifference: 0,
    },
  ]),
) as Record<TeamId, GroupStanding>;

export interface GroupTable {
  readonly group: WorldCupGroup;
  readonly standings: readonly GroupStanding[];
  readonly teams: readonly Team[];
}

export function getGroupTable(group: WorldCupGroup): GroupTable {
  const teamIds = GROUP_ASSIGNMENTS[group];
  const teams = teamIds
    .map((id) => TEAM_BY_ID.get(teamId(id)))
    .filter((t): t is Team => t !== undefined);
  const standings = teams
    .map((t) => BASE_STANDINGS[t.id])
    .sort((a, b) => b.points - a.points || b.goalDifference - a.goalDifference);

  return { group, standings, teams };
}

export function getAllGroupTables(): readonly GroupTable[] {
  const groups = Object.keys(GROUP_ASSIGNMENTS) as WorldCupGroup[];
  return groups.map(getGroupTable);
}

export function getGroupStanding(
  teamIdValue: TeamId,
  _group: WorldCupGroup,
  _matchday = 1,
): GroupStanding {
  return (
    BASE_STANDINGS[teamIdValue] ?? {
      teamId: teamIdValue,
      played: 0,
      points: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      goalDifference: 0,
    }
  );
}

export function getGroupStandings(
  group: WorldCupGroup,
  _matchday = 1,
): readonly GroupStanding[] {
  return getGroupTable(group).standings;
}

export function getTeamById(id: TeamId): Team | undefined {
  return TEAM_BY_ID.get(id);
}

export function getTeamByCode(code: string): Team | undefined {
  return TEAM_BY_CODE.get(code.toUpperCase());
}
