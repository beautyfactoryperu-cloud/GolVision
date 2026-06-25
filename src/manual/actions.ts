"use server";

import { revalidatePath } from "next/cache";
import type {
  FormActionState,
  PredictionErrorCategory,
  PredictionFailureType,
  PredictionOutcome,
} from "@/types";
import { EMPTY_FORM_STATE } from "@/types";
import {
  isoDateTime,
  matchId,
  predictionId,
  teamId,
  type MatchStage,
  type MatchStatus,
  type WorldCupGroup,
} from "@/types";
import { ALL_TEAMS, TEAM_BY_ID } from "@/src/data/worldCupGroups";
import { analyzeMatch } from "@/src/engine/analyzeMatch";
import { logActivity } from "@/src/manual/stores/activityLogStore";
import {
  collectErrors,
  deriveOutcomeFromScore,
  parseNumber,
  parseOptionalNumber,
  validateOdds,
  validateProbabilityPercent,
  validateRequired,
  validateScoreGoals,
  validateScoreString,
} from "@/src/manual/validation";
import { enrichMatch } from "@/lib/matches";
import {
  auditInjuryNewsAdded,
  auditMatchAdded,
  auditMatchEdited,
  auditOddsAdded,
  auditPredictionErrorAdded,
  auditResultAdded,
  auditTacticalNoteAdded,
} from "@/src/audit/auditHelpers";
import { repositories } from "@/src/repositories";

function success(message: string): FormActionState {
  revalidatePath("/");
  revalidatePath("/admin");
  return { ok: true, message, errors: {} };
}

function failure(
  errors: Record<string, string>,
  message = "Revisa los campos marcados.",
): FormActionState {
  return { ok: false, message, errors };
}

export async function addMatchAction(
  _prev: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const homeTeamId = String(formData.get("homeTeamId") ?? "");
  const awayTeamId = String(formData.get("awayTeamId") ?? "");
  const scheduledAt = String(formData.get("scheduledAt") ?? "");
  const group = String(formData.get("group") ?? "") as WorldCupGroup;
  const matchday = parseNumber(formData.get("matchday"));
  const venueName = String(formData.get("venueName") ?? "");
  const venueCity = String(formData.get("venueCity") ?? "");
  const venueCountry = String(formData.get("venueCountry") ?? "");
  const status = String(formData.get("status") ?? "scheduled") as MatchStatus;
  const stage = String(formData.get("stage") ?? "group") as MatchStage;

  const errors = collectErrors([
    ["homeTeamId", validateRequired(homeTeamId, "Equipo local")],
    ["awayTeamId", validateRequired(awayTeamId, "Equipo visitante")],
    ["scheduledAt", validateRequired(scheduledAt, "Fecha y hora")],
    ["group", validateRequired(group, "Grupo")],
    ["venueName", validateRequired(venueName, "Estadio")],
    ["venueCity", validateRequired(venueCity, "Ciudad")],
    ["venueCountry", validateRequired(venueCountry, "País")],
  ]);

  if (homeTeamId && awayTeamId && homeTeamId === awayTeamId) {
    errors.awayTeamId = "Local y visitante deben ser distintos.";
  }
  if (Number.isNaN(matchday) || matchday < 1 || matchday > 3) {
    errors.matchday = "Jornada debe ser 1, 2 o 3.";
  }
  if (!TEAM_BY_ID.get(teamId(homeTeamId)) || !TEAM_BY_ID.get(teamId(awayTeamId))) {
    errors.homeTeamId = errors.homeTeamId ?? "Selección no válida.";
  }

  if (Object.keys(errors).length > 0) return failure(errors);

  const newMatch = await repositories.matches.create({
    homeTeamId: teamId(homeTeamId),
    awayTeamId: teamId(awayTeamId),
    scheduledAt: isoDateTime(new Date(scheduledAt).toISOString()),
    status,
    stage,
    group,
    matchday,
    venue: {
      name: venueName.trim(),
      city: venueCity.trim(),
      country: venueCountry.trim(),
    },
  });

  const homeTeamObj = TEAM_BY_ID.get(teamId(homeTeamId));
  const awayTeamObj = TEAM_BY_ID.get(teamId(awayTeamId));
  const matchLabel  = homeTeamObj && awayTeamObj
    ? `${homeTeamObj.name} vs ${awayTeamObj.name}`
    : newMatch.id;

  auditMatchAdded({ matchId: newMatch.id, label: matchLabel, data: newMatch });

  return success("Partido añadido correctamente.");
}

export async function editMatchAction(
  _prev: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const id = String(formData.get("matchId") ?? "");
  const scheduledAt = String(formData.get("scheduledAt") ?? "");
  const status = String(formData.get("status") ?? "") as MatchStatus;
  const matchday = parseNumber(formData.get("matchday"));
  const venueName = String(formData.get("venueName") ?? "");
  const venueCity = String(formData.get("venueCity") ?? "");
  const venueCountry = String(formData.get("venueCountry") ?? "");

  const errors = collectErrors([
    ["matchId", validateRequired(id, "Partido")],
    ["scheduledAt", validateRequired(scheduledAt, "Fecha y hora")],
    ["status", validateRequired(status, "Estado")],
    ["venueName", validateRequired(venueName, "Estadio")],
  ]);

  if (Number.isNaN(matchday) || matchday < 1) {
    errors.matchday = "Jornada inválida.";
  }

  if (Object.keys(errors).length > 0) return failure(errors);

  const previousMatch = await repositories.matches.getById(matchId(id));
  const updated = await repositories.matches.update(matchId(id), {
    scheduledAt: isoDateTime(new Date(scheduledAt).toISOString()),
    status,
    matchday,
    venue: {
      name: venueName.trim(),
      city: venueCity.trim(),
      country: venueCountry.trim(),
    },
  });

  if (!updated) {
    return failure({ matchId: "Partido no encontrado." });
  }

  auditMatchEdited({
    matchId:       id,
    label:         `Partido ${id}`,
    previousValue: previousMatch,
    newValue:      updated,
  });

  return success(`Partido ${id} actualizado.`);
}

export async function addOddsAction(
  _prev: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const matchIdRaw = String(formData.get("matchId") ?? "");
  const homeWin = parseNumber(formData.get("homeWin"));
  const draw = parseNumber(formData.get("draw"));
  const awayWin = parseNumber(formData.get("awayWin"));
  const over15 = parseNumber(formData.get("over15"));
  const under45 = parseNumber(formData.get("under45"));
  const bttsYes = parseNumber(formData.get("bttsYes"));
  const estimatedProb = parseOptionalNumber(formData.get("estimatedProbabilityPct"));

  const errors = collectErrors([
    ["matchId", validateRequired(matchIdRaw, "Partido")],
    ["homeWin", validateOdds(homeWin, "Cuota local")],
    ["draw", validateOdds(draw, "Cuota empate")],
    ["awayWin", validateOdds(awayWin, "Cuota visitante")],
    ["over15", validateOdds(over15, "Más de 1.5")],
    ["under45", validateOdds(under45, "Menos de 4.5")],
    ["bttsYes", validateOdds(bttsYes, "Ambos anotan")],
  ]);

  if (estimatedProb !== null) {
    const probErr = validateProbabilityPercent(
      estimatedProb,
      "Probabilidad estimada",
    );
    if (probErr) errors.estimatedProbabilityPct = probErr;
  }

  if (Object.keys(errors).length > 0) return failure(errors);

  const oddsMatchRecord = await repositories.matches.getById(matchId(matchIdRaw));
  if (!oddsMatchRecord) {
    return failure({ matchId: "Partido no encontrado." });
  }

  const oddsSnapshot = await repositories.odds.create(matchId(matchIdRaw), {
    homeWin,
    draw,
    awayWin,
    over15,
    under45,
    bttsYes,
  });

  const oddsEnriched  = enrichMatch(oddsMatchRecord);
  const oddsMatchLabel = oddsEnriched
    ? `${oddsEnriched.homeTeam.name} vs ${oddsEnriched.awayTeam.name}`
    : matchIdRaw;

  auditOddsAdded({ matchId: matchIdRaw, label: oddsMatchLabel, data: oddsSnapshot });

  return success("Cuotas guardadas para el partido.");
}

export async function addResultAction(
  _prev: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const matchIdRaw = String(formData.get("matchId") ?? "");
  const scoreString = String(formData.get("score") ?? "");
  const predictionCorrect = formData.get("predictionCorrect") === "on";
  const errorReason = String(formData.get("errorReason") ?? "").trim();
  const lessonLearned = String(formData.get("lessonLearned") ?? "").trim();
  const recommendedAdjustment = String(
    formData.get("recommendedAdjustment") ?? "",
  ).trim();
  const failureType = String(
    formData.get("failureType") ?? "other",
  ) as PredictionFailureType;
  const category = String(
    formData.get("category") ?? "other",
  ) as PredictionErrorCategory;

  const errors = collectErrors([
    ["matchId", validateRequired(matchIdRaw, "Partido")],
    ["score", validateScoreString(scoreString)],
  ]);

  const parsed = scoreString.match(/^(\d+)\s*[-:]\s*(\d+)$/);
  const homeGoals = parsed ? Number(parsed[1]) : NaN;
  const awayGoals = parsed ? Number(parsed[2]) : NaN;

  Object.assign(errors, validateScoreGoals(homeGoals, awayGoals));

  if (!predictionCorrect) {
    if (!errorReason) errors.errorReason = "Motivo del error es obligatorio.";
    if (!lessonLearned) errors.lessonLearned = "Lección aprendida es obligatoria.";
  }

  if (Object.keys(errors).length > 0) return failure(errors);

  const matchRecord = await repositories.matches.getById(matchId(matchIdRaw));
  if (!matchRecord) {
    return failure({ matchId: "Partido no encontrado." });
  }

  const enriched = enrichMatch(matchRecord);
  if (!enriched) {
    return failure({ matchId: "No se pudo cargar el partido." });
  }

  const analysis = analyzeMatch(enriched);
  const actualOutcome = deriveOutcomeFromScore(homeGoals, awayGoals);

  await repositories.matches.setResult(matchId(matchIdRaw), homeGoals, awayGoals, "finished");

  const resultMatchLabel = `${enriched.homeTeam.name} vs ${enriched.awayTeam.name}`;

  if (!predictionCorrect) {
    const { homeTeam, awayTeam } = enriched;
    await repositories.predictionErrors.create({
      matchId: matchId(matchIdRaw),
      matchLabel: `${homeTeam.name} vs ${awayTeam.name}`,
      predictionId: predictionId(`pred-${matchIdRaw}`),
      predictedOutcome: analysis.predictedOutcome,
      predictedScore: analysis.predictedScore,
      actualOutcome,
      actualScore: { home: homeGoals, away: awayGoals },
      errorReason,
      category,
      failureType,
      lessonLearned,
      recommendedAdjustment:
        recommendedAdjustment ||
        "Revisar modelo con el nuevo resultado registrado manualmente.",
    });
    logActivity(
      "result",
      `Resultado ${homeGoals}-${awayGoals} · predicción fallida registrada`,
    );
  } else {
    logActivity(
      "result",
      `Resultado ${homeGoals}-${awayGoals} · predicción acertada`,
    );
  }

  auditResultAdded({
    matchId:            matchIdRaw,
    label:              resultMatchLabel,
    homeGoals,
    awayGoals,
    predictionWasRight: predictionCorrect,
  });

  return success(
    predictionCorrect
      ? "Resultado guardado. Predicción marcada como acertada."
      : "Resultado guardado y error de predicción registrado.",
  );
}

export async function addPredictionErrorAction(
  _prev: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const matchIdRaw = String(formData.get("matchId") ?? "");
  const predictedOutcome = String(
    formData.get("predictedOutcome") ?? "",
  ) as PredictionOutcome;
  const actualOutcome = String(formData.get("actualOutcome") ?? "") as PredictionOutcome;
  const predictedScoreStr = String(formData.get("predictedScore") ?? "");
  const actualScoreStr = String(formData.get("actualScore") ?? "");
  const errorReason = String(formData.get("errorReason") ?? "").trim();
  const lessonLearned = String(formData.get("lessonLearned") ?? "").trim();
  const recommendedAdjustment = String(
    formData.get("recommendedAdjustment") ?? "",
  ).trim();
  const failureType = String(
    formData.get("failureType") ?? "other",
  ) as PredictionFailureType;
  const category = String(
    formData.get("category") ?? "other",
  ) as PredictionErrorCategory;

  const errors = collectErrors([
    ["matchId", validateRequired(matchIdRaw, "Partido")],
    ["predictedOutcome", validateRequired(predictedOutcome, "Resultado predicho")],
    ["actualOutcome", validateRequired(actualOutcome, "Resultado real")],
    ["predictedScore", validateScoreString(predictedScoreStr)],
    ["actualScore", validateScoreString(actualScoreStr)],
    ["errorReason", validateRequired(errorReason, "Motivo del error")],
    ["lessonLearned", validateRequired(lessonLearned, "Lección aprendida")],
  ]);

  if (Object.keys(errors).length > 0) return failure(errors);

  const predParsed = predictedScoreStr.match(/^(\d+)\s*[-:]\s*(\d+)$/);
  const actParsed = actualScoreStr.match(/^(\d+)\s*[-:]\s*(\d+)$/);
  if (!predParsed || !actParsed) {
    return failure({ predictedScore: "Formato de marcador inválido." });
  }

  const matchRecordForError = await repositories.matches.getById(matchId(matchIdRaw));
  const enrichedForError = matchRecordForError ? enrichMatch(matchRecordForError) : null;
  const matchLabel = enrichedForError
    ? `${enrichedForError.homeTeam.name} vs ${enrichedForError.awayTeam.name}`
    : matchIdRaw;

  await repositories.predictionErrors.create({
    matchId: matchId(matchIdRaw),
    matchLabel,
    predictionId: predictionId(`pred-${matchIdRaw}-manual`),
    predictedOutcome,
    predictedScore: {
      home: Number(predParsed[1]),
      away: Number(predParsed[2]),
    },
    actualOutcome,
    actualScore: {
      home: Number(actParsed[1]),
      away: Number(actParsed[2]),
    },
    errorReason,
    category,
    failureType,
    lessonLearned,
    recommendedAdjustment:
      recommendedAdjustment || "Ajustar reglas según error manual registrado.",
  });

  logActivity("prediction_error", `Error registrado: ${matchLabel}`);
  auditPredictionErrorAdded({
    matchId: matchIdRaw,
    label:   matchLabel,
    data:    { predictedOutcome, actualOutcome, errorReason, lessonLearned },
  });
  return success("Error de predicción registrado.");
}

export async function addInjuryNewsAction(
  _prev: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const type = String(formData.get("type") ?? "news") as "injury" | "news";
  const teamIdRaw = String(formData.get("teamId") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const playerName = String(formData.get("playerName") ?? "").trim() || null;
  const severity = String(formData.get("severity") ?? "") || null;
  const status = String(formData.get("status") ?? "") || null;

  const team = TEAM_BY_ID.get(teamId(teamIdRaw));

  const errors = collectErrors([
    ["teamId", validateRequired(teamIdRaw, "Selección")],
    ["title", validateRequired(title, "Título")],
    ["description", validateRequired(description, "Descripción")],
  ]);

  if (type === "injury" && !playerName) {
    errors.playerName = "Jugador obligatorio para lesiones.";
  }

  if (Object.keys(errors).length > 0) return failure(errors);
  if (!team) return failure({ teamId: "Selección no válida." });

  const injEntry = await repositories.injuryNews.create({
    type,
    teamId: team.id,
    teamName: team.name,
    playerName,
    title,
    description,
    severity:
      severity === "minor" || severity === "moderate" || severity === "severe"
        ? severity
        : null,
    status:
      status === "recovering" ||
      status === "doubtful" ||
      status === "out" ||
      status === "fit"
        ? status
        : null,
  });

  auditInjuryNewsAdded({
    id:    injEntry.id,
    label: playerName ? `${playerName} · ${team.name}` : `${title} · ${team.name}`,
    type,
    data:  injEntry,
  });

  return success(
    type === "injury" ? "Lesión registrada." : "Noticia registrada.",
  );
}

export async function addTacticalNoteAction(
  _prev: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const matchIdRaw = String(formData.get("matchId") ?? "");
  const teamIdRaw = String(formData.get("teamId") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  const content = String(formData.get("content") ?? "").trim();

  const errors = collectErrors([
    ["matchId", validateRequired(matchIdRaw, "Partido")],
    ["title", validateRequired(title, "Título")],
    ["content", validateRequired(content, "Contenido")],
  ]);

  if (Object.keys(errors).length > 0) return failure(errors);

  const noteMatchRecord = await repositories.matches.getById(matchId(matchIdRaw));
  const noteEnriched = noteMatchRecord ? enrichMatch(noteMatchRecord) : null;
  if (!noteEnriched) {
    return failure({ matchId: "Partido no encontrado." });
  }

  const team =
    teamIdRaw && TEAM_BY_ID.get(teamId(teamIdRaw))
      ? TEAM_BY_ID.get(teamId(teamIdRaw))!
      : null;

  const noteEntry = await repositories.tacticalNotes.create({
    matchId: matchId(matchIdRaw),
    matchLabel: `${noteEnriched.homeTeam.name} vs ${noteEnriched.awayTeam.name}`,
    teamId: team?.id ?? null,
    teamName: team?.name ?? null,
    title,
    content,
  });

  auditTacticalNoteAdded({
    noteId:  noteEntry.id,
    matchId: matchIdRaw,
    label:   noteEntry.matchLabel,
    data:    noteEntry,
  });

  return success("Nota táctica guardada.");
}

export type AdminFormOptions = Awaited<
  ReturnType<typeof import("@/lib/admin-data").getAdminFormOptions>
>;
