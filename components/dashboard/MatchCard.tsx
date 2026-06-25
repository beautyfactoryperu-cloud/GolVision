import Link from "next/link";
import type { MatchAnalysisWithMatch, MatchWithTeams } from "@/types";
import {
  formatDateTime,
  formatPredictionOutcome,
  formatProbability,
  formatScore,
} from "@/lib/format";
import { ConfidenceBadge } from "./ConfidenceBadge";
import { StatusBadge } from "./StatusBadge";
import { ValuePickInline } from "./ValuePickCard";

interface MatchCardProps {
  match: MatchWithTeams;
  analysis?: MatchAnalysisWithMatch;
}

export function MatchCard({ match, analysis }: MatchCardProps) {
  const { homeTeam, awayTeam } = match;
  const score = match.match.score;

  return (
    <article className="gv-match">
      {/* meta row */}
      <div className="gv-match__meta">
        <span className="gv-match__badge">
          Grupo {match.match.group} · Jornada {match.match.matchday}
        </span>
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <StatusBadge status={match.match.status} />
          <Link href={`/matches/${match.match.id}`} className="gv-match-link">
            Ver análisis →
          </Link>
        </div>
      </div>

      {/* teams */}
      <div className="gv-match__teams">
        <div className="gv-match__team">
          <span className="gv-match__flag">{homeTeam.flagEmoji}</span>
          <div>
            <p className="gv-match__team-name">{homeTeam.name}</p>
            <p className="gv-match__team-rank">#{homeTeam.fifaRanking} FIFA</p>
          </div>
        </div>

        <div className="gv-match__score-area">
          {score ? (
            <p className="gv-match__score">
              {formatScore(score.home, score.away)}
            </p>
          ) : (
            <p className="gv-match__score" style={{ color: "var(--gv-text-3)" }}>vs</p>
          )}
          <p className="gv-match__time">{formatDateTime(match.match.scheduledAt)}</p>
        </div>

        <div className="gv-match__team gv-match__team--away">
          <span className="gv-match__flag">{awayTeam.flagEmoji}</span>
          <div>
            <p className="gv-match__team-name">{awayTeam.name}</p>
            <p className="gv-match__team-rank">#{awayTeam.fifaRanking} FIFA</p>
          </div>
        </div>
      </div>

      {/* analysis */}
      {analysis && (
        <div className="gv-match__analysis">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.5rem" }}>
            <p className="gv-match__short">
              {formatPredictionOutcome(analysis.predictedOutcome)}{" "}
              ({formatScore(analysis.predictedScore.home, analysis.predictedScore.away)})
              {" "}— {analysis.shortExplanation}
            </p>
            <ConfidenceBadge level={analysis.confidenceLevel} score={analysis.confidence} />
          </div>

          {/* probability bars */}
          <div className="gv-match__probs">
            <ProbBar label="Local" value={analysis.estimatedProbability.homeWin} />
            <ProbBar label="Empate" value={analysis.estimatedProbability.draw} />
            <ProbBar label="Visitante" value={analysis.estimatedProbability.awayWin} />
          </div>

          {/* picks */}
          <div className="gv-match__picks">
            <ValuePickInline title="Conservador" pick={analysis.conservativePick} />
            <ValuePickInline title="Valor" pick={analysis.valuePick} />
            <ValuePickInline title="Agresivo" pick={analysis.aggressivePick} />
          </div>

          {analysis.picksToAvoid.length > 0 && (
            <div className="gv-avoid-item" style={{ marginTop: 0 }}>
              <div>
                <p className="gv-avoid-item__label" style={{ fontSize: "0.6875rem" }}>
                  Evitar: {analysis.picksToAvoid.map((p) => p.label).join(" · ")}
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      <p className="gv-match__venue">
        {match.match.venue.name}, {match.match.venue.city}
      </p>
    </article>
  );
}

function ProbBar({ label, value }: { label: string; value: number }) {
  return (
    <div className="gv-prob-bar">
      <div className="gv-prob-bar__header">
        <span>{label}</span>
        <span>{formatProbability(value)}</span>
      </div>
      <div className="gv-prob-bar__track">
        <div className="gv-prob-bar__fill" style={{ width: `${value * 100}%` }} />
      </div>
    </div>
  );
}
