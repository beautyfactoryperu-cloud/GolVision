import type { PredictionWithMatch } from "@/types";
import {
  formatPredictionOutcome,
  formatProbability,
  formatScore,
} from "@/lib/format";
import { ConfidenceBadge } from "./ConfidenceBadge";

interface PredictionPanelProps {
  prediction: PredictionWithMatch;
}

export function PredictionPanel({ prediction }: PredictionPanelProps) {
  const { match, homeTeam, awayTeam } = prediction.match;

  return (
    <section className="rounded-lg border border-zinc-200 bg-zinc-50 p-5 dark:border-zinc-800 dark:bg-zinc-950">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
            Predicción destacada
          </p>
          <h2 className="mt-1 text-lg font-semibold">
            {homeTeam.flagEmoji} {homeTeam.name} vs {awayTeam.name}{" "}
            {awayTeam.flagEmoji}
          </h2>
        </div>
        <ConfidenceBadge
          level={prediction.confidenceLevel}
          score={prediction.confidence}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-md bg-white p-3 dark:bg-zinc-900">
          <p className="text-xs text-zinc-500">Resultado</p>
          <p className="mt-1 font-semibold">
            {formatPredictionOutcome(prediction.predictedOutcome)}
          </p>
        </div>
        <div className="rounded-md bg-white p-3 dark:bg-zinc-900">
          <p className="text-xs text-zinc-500">Marcador</p>
          <p className="mt-1 font-semibold tabular-nums">
            {formatScore(
              prediction.predictedScore.home,
              prediction.predictedScore.away,
            )}
          </p>
        </div>
        <div className="rounded-md bg-white p-3 dark:bg-zinc-900">
          <p className="text-xs text-zinc-500">Modelo</p>
          <p className="mt-1 font-mono text-sm">{prediction.modelVersion}</p>
        </div>
      </div>

      <div className="mt-4 grid gap-2 sm:grid-cols-3">
        <ProbabilityBar
          label="Local"
          value={prediction.homeWinProbability}
        />
        <ProbabilityBar label="Empate" value={prediction.drawProbability} />
        <ProbabilityBar
          label="Visitante"
          value={prediction.awayWinProbability}
        />
      </div>

      <div className="mt-4">
        <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
          Razonamiento
        </p>
        <ul className="mt-2 space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
          {prediction.reasoning.map((reason) => (
            <li key={reason}>· {reason}</li>
          ))}
        </ul>
      </div>

      <p className="mt-3 text-xs text-zinc-400">
        Partido: {match.id} · Generado:{" "}
        {new Date(prediction.createdAt).toLocaleString("es-ES")}
      </p>
    </section>
  );
}

function ProbabilityBar({
  label,
  value,
}: {
  label: string;
  value: number;
}) {
  return (
    <div>
      <div className="mb-1 flex justify-between text-xs">
        <span>{label}</span>
        <span className="tabular-nums">{formatProbability(value)}</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
        <div
          className="h-full rounded-full bg-zinc-700 dark:bg-zinc-300"
          style={{ width: `${value * 100}%` }}
        />
      </div>
    </div>
  );
}
