export type PredictionFailureType =
  | "overestimated_attack"
  | "underestimated_low_block"
  | "overestimated_offensive_need"
  | "tight_match_missed"
  | "overestimated_goal_volume"
  | "underestimated_team"
  | "overestimated_team"
  | "injury_impact_missed"
  | "tactical_surprise"
  | "other";

export const FAILURE_TYPE_LABELS: Record<PredictionFailureType, string> = {
  overestimated_attack: "Ataque sobreestimado",
  underestimated_low_block: "Bloque bajo subestimado",
  overestimated_offensive_need: "Necesidad ofensiva sobreestimada",
  tight_match_missed: "Partido cerrado no previsto",
  overestimated_goal_volume: "Volumen de goles sobreestimado",
  underestimated_team: "Equipo subestimado",
  overestimated_team: "Equipo sobreestimado",
  injury_impact_missed: "Impacto de lesión ignorado",
  tactical_surprise: "Sorpresa táctica",
  other: "Otro",
};
