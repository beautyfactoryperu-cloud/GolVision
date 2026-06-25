"use client";

import { useState } from "react";
import type { AdminFormOptions } from "@/lib/admin-data";
import {
  addInjuryNewsAction,
  addMatchAction,
  addOddsAction,
  addPredictionErrorAction,
  addResultAction,
  addTacticalNoteAction,
  editMatchAction,
} from "@/src/manual/actions";
import {
  FieldError,
  FormMessage,
  FormSection,
  Label,
  SelectInput,
  SubmitButton,
  TextArea,
  TextInput,
  useManualForm,
} from "./FormFields";

const GROUPS = "ABCDEFGHIJKL".split("");
const OUTCOMES = [
  { value: "home_win", label: "Victoria local" },
  { value: "draw", label: "Empate" },
  { value: "away_win", label: "Victoria visitante" },
];

export function ManualInputForms({ options }: { options: AdminFormOptions }) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <AddMatchForm teams={options.teams} />
      <EditMatchForm matches={options.matches} />
      <AddOddsForm matches={options.matches} />
      <AddResultForm matches={options.matches} />
      <AddPredictionErrorForm matches={options.matches} />
      <AddInjuryNewsForm teams={options.teams} />
      <AddTacticalNoteForm matches={options.matches} teams={options.teams} />
    </div>
  );
}

function AddMatchForm({
  teams,
}: {
  teams: AdminFormOptions["teams"];
}) {
  const [state, action, pending] = useManualForm(addMatchAction);

  return (
    <FormSection title="Añadir partido" description="Nuevo partido en memoria local.">
      <form action={action} className="space-y-3">
        <FormMessage state={state} />
        <div>
          <Label htmlFor="add-home">Local</Label>
          <SelectInput id="add-home" name="homeTeamId" required defaultValue="">
            <option value="" disabled>
              Seleccionar…
            </option>
            {teams.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} (Gr. {t.group})
              </option>
            ))}
          </SelectInput>
          <FieldError name="homeTeamId" errors={state.errors} />
        </div>
        <div>
          <Label htmlFor="add-away">Visitante</Label>
          <SelectInput id="add-away" name="awayTeamId" required defaultValue="">
            <option value="" disabled>
              Seleccionar…
            </option>
            {teams.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} (Gr. {t.group})
              </option>
            ))}
          </SelectInput>
          <FieldError name="awayTeamId" errors={state.errors} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label htmlFor="add-group">Grupo</Label>
            <SelectInput id="add-group" name="group" required defaultValue="A">
              {GROUPS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </SelectInput>
          </div>
          <div>
            <Label htmlFor="add-md">Jornada</Label>
            <TextInput
              id="add-md"
              name="matchday"
              type="number"
              min={1}
              max={3}
              defaultValue={1}
              required
            />
            <FieldError name="matchday" errors={state.errors} />
          </div>
        </div>
        <div>
          <Label htmlFor="add-date">Fecha y hora</Label>
          <TextInput
            id="add-date"
            name="scheduledAt"
            type="datetime-local"
            required
          />
          <FieldError name="scheduledAt" errors={state.errors} />
        </div>
        <div className="grid grid-cols-3 gap-2">
          <div>
            <Label htmlFor="add-venue">Estadio</Label>
            <TextInput id="add-venue" name="venueName" required />
            <FieldError name="venueName" errors={state.errors} />
          </div>
          <div>
            <Label htmlFor="add-city">Ciudad</Label>
            <TextInput id="add-city" name="venueCity" required />
          </div>
          <div>
            <Label htmlFor="add-country">País</Label>
            <TextInput id="add-country" name="venueCountry" required />
          </div>
        </div>
        <input type="hidden" name="status" value="scheduled" />
        <input type="hidden" name="stage" value="group" />
        <SubmitButton label={pending ? "Guardando…" : "Añadir partido"} />
      </form>
    </FormSection>
  );
}

function EditMatchForm({ matches }: { matches: AdminFormOptions["matches"] }) {
  const [state, action, pending] = useManualForm(editMatchAction);
  const [selected, setSelected] = useState<string>(matches[0]?.id ?? "");

  const current = matches.find((m) => m.id === selected);

  return (
    <FormSection title="Editar partido">
      <form action={action} className="space-y-3">
        <FormMessage state={state} />
        <div>
          <Label htmlFor="edit-match">Partido</Label>
          <SelectInput
            id="edit-match"
            name="matchId"
            required
            value={selected}
            onChange={(e) => setSelected(e.target.value)}
          >
            {matches.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label} · Gr. {m.group}
              </option>
            ))}
          </SelectInput>
        </div>
        {current && (
          <>
            <div>
              <Label htmlFor="edit-date">Fecha y hora</Label>
              <TextInput
                id="edit-date"
                name="scheduledAt"
                type="datetime-local"
                defaultValue={current.scheduledAt.slice(0, 16)}
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="edit-status">Estado</Label>
                <SelectInput
                  id="edit-status"
                  name="status"
                  defaultValue={current.status}
                >
                  <option value="scheduled">Programado</option>
                  <option value="live">En vivo</option>
                  <option value="halftime">Descanso</option>
                  <option value="finished">Finalizado</option>
                  <option value="postponed">Aplazado</option>
                  <option value="cancelled">Cancelado</option>
                </SelectInput>
              </div>
              <div>
                <Label htmlFor="edit-md">Jornada</Label>
                <TextInput
                  id="edit-md"
                  name="matchday"
                  type="number"
                  defaultValue={current.matchday}
                  min={1}
                  required
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <TextInput
                name="venueName"
                defaultValue={current.venue.name}
                placeholder="Estadio"
                required
              />
              <TextInput
                name="venueCity"
                defaultValue={current.venue.city}
                placeholder="Ciudad"
              />
              <TextInput
                name="venueCountry"
                defaultValue={current.venue.country}
                placeholder="País"
              />
            </div>
          </>
        )}
        <SubmitButton label={pending ? "Actualizando…" : "Guardar cambios"} />
      </form>
    </FormSection>
  );
}

function AddOddsForm({ matches }: { matches: AdminFormOptions["matches"] }) {
  const [state, action, pending] = useManualForm(addOddsAction);

  return (
    <FormSection
      title="Añadir cuotas"
      description="Cuota debe ser > 1. Probabilidad estimada opcional (0–100)."
    >
      <form action={action} className="space-y-3">
        <FormMessage state={state} />
        <div>
          <Label htmlFor="odds-match">Partido</Label>
          <SelectInput id="odds-match" name="matchId" required defaultValue="">
            <option value="" disabled>
              Seleccionar…
            </option>
            {matches.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </SelectInput>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <div>
            <Label htmlFor="odds-home">Local</Label>
            <TextInput id="odds-home" name="homeWin" type="number" step="0.01" min="1.01" required />
            <FieldError name="homeWin" errors={state.errors} />
          </div>
          <div>
            <Label htmlFor="odds-draw">Empate</Label>
            <TextInput id="odds-draw" name="draw" type="number" step="0.01" min="1.01" required />
            <FieldError name="draw" errors={state.errors} />
          </div>
          <div>
            <Label htmlFor="odds-away">Visitante</Label>
            <TextInput id="odds-away" name="awayWin" type="number" step="0.01" min="1.01" required />
            <FieldError name="awayWin" errors={state.errors} />
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <div>
            <Label htmlFor="odds-o15">Más 1.5</Label>
            <TextInput id="odds-o15" name="over15" type="number" step="0.01" min="1.01" required />
          </div>
          <div>
            <Label htmlFor="odds-u45">Menos 4.5</Label>
            <TextInput id="odds-u45" name="under45" type="number" step="0.01" min="1.01" required />
          </div>
          <div>
            <Label htmlFor="odds-btts">Ambos anotan</Label>
            <TextInput id="odds-btts" name="bttsYes" type="number" step="0.01" min="1.01" required />
          </div>
        </div>
        <div>
          <Label htmlFor="odds-prob">Prob. estimada % (opcional)</Label>
          <TextInput
            id="odds-prob"
            name="estimatedProbabilityPct"
            type="number"
            min={0}
            max={100}
            step="0.1"
          />
          <FieldError name="estimatedProbabilityPct" errors={state.errors} />
        </div>
        <SubmitButton label={pending ? "Guardando…" : "Guardar cuotas"} />
      </form>
    </FormSection>
  );
}

function AddResultForm({ matches }: { matches: AdminFormOptions["matches"] }) {
  const [state, action, pending] = useManualForm(addResultAction);
  const [failed, setFailed] = useState(false);

  return (
    <FormSection
      title="Añadir resultado real"
      description="Actualiza estado a finalizado. Si falló la predicción, registra el error."
    >
      <form action={action} className="space-y-3">
        <FormMessage state={state} />
        <div>
          <Label htmlFor="res-match">Partido</Label>
          <SelectInput id="res-match" name="matchId" required defaultValue="">
            <option value="" disabled>
              Seleccionar…
            </option>
            {matches.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </SelectInput>
        </div>
        <div>
          <Label htmlFor="res-score">Resultado (ej. 2-1)</Label>
          <TextInput id="res-score" name="score" placeholder="2-1" required />
          <FieldError name="score" errors={state.errors} />
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            name="predictionCorrect"
            defaultChecked
            onChange={(e) => setFailed(!e.target.checked)}
          />
          La predicción acertó
        </label>
        {failed && (
          <div className="space-y-2 rounded-md border border-amber-200 bg-amber-50 p-3 dark:border-amber-900 dark:bg-amber-950/30">
            <div>
              <Label htmlFor="res-reason">Motivo del error</Label>
              <TextArea id="res-reason" name="errorReason" required={failed} />
              <FieldError name="errorReason" errors={state.errors} />
            </div>
            <div>
              <Label htmlFor="res-lesson">Lección aprendida</Label>
              <TextArea id="res-lesson" name="lessonLearned" required={failed} />
              <FieldError name="lessonLearned" errors={state.errors} />
            </div>
            <div>
              <Label htmlFor="res-adj">Ajuste recomendado</Label>
              <TextInput id="res-adj" name="recommendedAdjustment" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <SelectInput name="failureType" defaultValue="other">
                <option value="underestimated_low_block">Bloque bajo</option>
                <option value="overestimated_goal_volume">Volumen goles</option>
                <option value="tight_match_missed">Partido cerrado</option>
                <option value="other">Otro</option>
              </SelectInput>
              <SelectInput name="category" defaultValue="other">
                <option value="overestimated_goals">Goles sobreestimados</option>
                <option value="underestimated_team">Equipo subestimado</option>
                <option value="other">Otro</option>
              </SelectInput>
            </div>
          </div>
        )}
        <SubmitButton label={pending ? "Guardando…" : "Registrar resultado"} />
      </form>
    </FormSection>
  );
}

function AddPredictionErrorForm({
  matches,
}: {
  matches: AdminFormOptions["matches"];
}) {
  const [state, action, pending] = useManualForm(addPredictionErrorAction);

  return (
    <FormSection title="Añadir error de predicción">
      <form action={action} className="space-y-3">
        <FormMessage state={state} />
        <div>
          <Label htmlFor="err-match">Partido</Label>
          <SelectInput id="err-match" name="matchId" required defaultValue="">
            <option value="" disabled>
              Seleccionar…
            </option>
            {matches.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </SelectInput>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <Label htmlFor="err-pred-out">Predicho</Label>
            <SelectInput id="err-pred-out" name="predictedOutcome" required>
              {OUTCOMES.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </SelectInput>
          </div>
          <div>
            <Label htmlFor="err-act-out">Real</Label>
            <SelectInput id="err-act-out" name="actualOutcome" required>
              {OUTCOMES.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </SelectInput>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <Label htmlFor="err-pred-score">Marcador predicho</Label>
            <TextInput id="err-pred-score" name="predictedScore" placeholder="2-0" required />
            <FieldError name="predictedScore" errors={state.errors} />
          </div>
          <div>
            <Label htmlFor="err-act-score">Marcador real</Label>
            <TextInput id="err-act-score" name="actualScore" placeholder="1-1" required />
            <FieldError name="actualScore" errors={state.errors} />
          </div>
        </div>
        <TextArea name="errorReason" placeholder="Motivo del error" required />
        <FieldError name="errorReason" errors={state.errors} />
        <TextArea name="lessonLearned" placeholder="Lección aprendida" required />
        <FieldError name="lessonLearned" errors={state.errors} />
        <TextInput name="recommendedAdjustment" placeholder="Ajuste recomendado" />
        <SubmitButton label={pending ? "Registrando…" : "Registrar error"} />
      </form>
    </FormSection>
  );
}

function AddInjuryNewsForm({ teams }: { teams: AdminFormOptions["teams"] }) {
  const [state, action, pending] = useManualForm(addInjuryNewsAction);
  const [type, setType] = useState<"injury" | "news">("injury");

  return (
    <FormSection title="Lesión o noticia">
      <form action={action} className="space-y-3">
        <FormMessage state={state} />
        <div className="flex gap-4">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="radio"
              name="type"
              value="injury"
              checked={type === "injury"}
              onChange={() => setType("injury")}
            />
            Lesión
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="radio"
              name="type"
              value="news"
              checked={type === "news"}
              onChange={() => setType("news")}
            />
            Noticia
          </label>
        </div>
        <SelectInput name="teamId" required defaultValue="">
          <option value="" disabled>
            Selección…
          </option>
          {teams.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </SelectInput>
        {type === "injury" && (
          <>
            <TextInput name="playerName" placeholder="Jugador" required />
            <FieldError name="playerName" errors={state.errors} />
            <div className="grid grid-cols-2 gap-2">
              <SelectInput name="severity" defaultValue="moderate">
                <option value="minor">Leve</option>
                <option value="moderate">Moderada</option>
                <option value="severe">Grave</option>
              </SelectInput>
              <SelectInput name="status" defaultValue="doubtful">
                <option value="recovering">Recuperándose</option>
                <option value="doubtful">Duda</option>
                <option value="out">Baja</option>
                <option value="fit">Apto</option>
              </SelectInput>
            </div>
          </>
        )}
        <TextInput name="title" placeholder="Título" required />
        <TextArea name="description" placeholder="Descripción" required />
        <SubmitButton label={pending ? "Guardando…" : "Añadir"} />
      </form>
    </FormSection>
  );
}

function AddTacticalNoteForm({
  matches,
  teams,
}: {
  matches: AdminFormOptions["matches"];
  teams: AdminFormOptions["teams"];
}) {
  const [state, action, pending] = useManualForm(addTacticalNoteAction);

  return (
    <FormSection title="Nota táctica">
      <form action={action} className="space-y-3">
        <FormMessage state={state} />
        <SelectInput name="matchId" required defaultValue="">
          <option value="" disabled>
            Partido…
          </option>
          {matches.map((m) => (
            <option key={m.id} value={m.id}>
              {m.label}
            </option>
          ))}
        </SelectInput>
        <SelectInput name="teamId" defaultValue="">
          <option value="">Equipo (opcional)</option>
          {teams.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </SelectInput>
        <TextInput name="title" placeholder="Título" required />
        <TextArea name="content" placeholder="Análisis táctico, alineación esperada…" required />
        <FieldError name="content" errors={state.errors} />
        <SubmitButton label={pending ? "Guardando…" : "Guardar nota"} />
      </form>
    </FormSection>
  );
}
