import { getDashboardData } from "@/lib/dashboard";
import { getIntelligenceExplanation } from "@/lib/intelligence";
import { groupMatchesByDate } from "@/lib/matches";
import { formatDateHeading } from "@/lib/format";
import { MatchCard } from "@/components/dashboard/MatchCard";
import { PickRankingPanel } from "@/components/dashboard/PickRankingPanel";
import { AnalysisPanel } from "@/components/dashboard/AnalysisPanel";
import { PredictionErrorsPanel } from "@/src/components/PredictionErrorsPanel";
import { IntelligenceExplanationPanel } from "@/components/intelligence/IntelligenceExplanationPanel";
import { PickReportPanel } from "@/components/messaging/PickReportPanel";
import { TopBar } from "@/components/layout/TopBar";
import { HomeWithPreloader } from "@/components/home/HomeWithPreloader";
import { getMessagingData } from "@/lib/messaging";

export default function Home() {
  const {
    matches,
    analyses,
    featuredAnalysis,
    pickRanking,
    predictionErrors,
    systemStatus,
  } = getDashboardData();

  const intelligenceExplanation = getIntelligenceExplanation();
  const { reports } = getMessagingData();

  const analysisByMatch = new Map(
    analyses.map((a) => [a.matchId, a]),
  );

  const matchesByDate = groupMatchesByDate(matches);
  const sortedDates = Object.keys(matchesByDate).sort();

  const activePicksCount = pickRanking.ranked.filter(
    (p) => p.category !== "avoid",
  ).length;

  const avgEdge =
    pickRanking.ranked.length > 0
      ? pickRanking.ranked.reduce((s, p) => s + p.edge, 0) /
        pickRanking.ranked.length
      : 0;

  return (
    <HomeWithPreloader>
      <TopBar matchCount={matches.length} picksCount={activePicksCount} />

      <div className="gv-page">
        {/* ── KPI Row ── */}
        <div className="gv-kpi-grid">
          <KpiCard
            label="Partidos"
            value={String(systemStatus.matchesLoaded)}
            sub="Mundial 2026 · Grupos A–L"
            accent="emerald"
          />
          <KpiCard
            label="Picks activos"
            value={String(activePicksCount)}
            sub={`de ${pickRanking.ranked.length} analizados`}
            accent="blue"
          />
          <KpiCard
            label="Edge promedio"
            value={`${(avgEdge * 100).toFixed(1)}%`}
            sub="Ventaja sobre cuota"
            accent="gold"
          />
          <KpiCard
            label="Análisis activos"
            value={String(systemStatus.activeAnalyses)}
            sub={`Modelo ${systemStatus.modelVersion}`}
            accent="violet"
          />
          <KpiCard
            label="Errores aprendidos"
            value={String(systemStatus.recordedErrors)}
            sub="Alimentan el motor IA"
            accent="red"
          />
        </div>

        {/* ── Top Picks ── */}
        <section>
          <div className="gv-section-header">
            <h2 className="gv-section-title">Top picks IA</h2>
            <span className="gv-section-count">
              {pickRanking.top.length} selecciones premium
            </span>
          </div>
          <PickRankingPanel
            top={pickRanking.top}
            ranked={pickRanking.ranked}
            avoid={pickRanking.avoid}
          />
        </section>

        {/* ── Report Generator ── */}
        <section>
          <div className="gv-section-header">
            <h2 className="gv-section-title">Mensajes profesionales</h2>
            <span className="gv-section-count">Listos para compartir</span>
          </div>
          <PickReportPanel reports={reports} />
        </section>

        {/* ── Intelligence Core Explanation ── */}
        {intelligenceExplanation && (
          <section>
            <div className="gv-section-header">
              <h2 className="gv-section-title">Intelligence Core</h2>
              <span className="gv-section-count">Análisis IA · Motor de razonamiento</span>
            </div>
            <IntelligenceExplanationPanel explanation={intelligenceExplanation} />
          </section>
        )}

        {/* ── Featured Analysis ── */}
        {featuredAnalysis && (
          <section>
            <div className="gv-section-header">
              <h2 className="gv-section-title">Análisis destacado</h2>
            </div>
            <AnalysisPanel analysis={featuredAnalysis} />
          </section>
        )}

        {/* ── Matches by date ── */}
        <section>
          <div className="gv-section-header">
            <h2 className="gv-section-title">Próximos partidos</h2>
            <span className="gv-section-count">{matches.length} partidos</span>
          </div>
          <div className="flex flex-col gap-6">
            {sortedDates.map((dateKey) => (
              <div key={dateKey}>
                <p className="mb-3 text-xs font-semibold text-[color:var(--gv-text-2)] uppercase tracking-widest">
                  {formatDateHeading(dateKey)}
                </p>
                <div className="flex flex-col gap-3">
                  {matchesByDate[dateKey].map((m) => (
                    <MatchCard
                      key={m.match.id}
                      match={m}
                      analysis={analysisByMatch.get(m.match.id)}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ── Memory / Errors ── */}
        <section>
          <div className="gv-section-header">
            <h2 className="gv-section-title">Memoria de errores</h2>
            <span className="gv-section-count">
              {predictionErrors.totalErrors} registros
            </span>
          </div>
          <PredictionErrorsPanel
            latestErrors={predictionErrors.latestErrors}
            lessonsLearned={predictionErrors.lessonsLearned}
            recommendedAdjustments={predictionErrors.recommendedAdjustments}
          />
        </section>
      </div>
    </HomeWithPreloader>
  );
}

function KpiCard({
  label,
  value,
  sub,
  accent,
}: {
  label: string;
  value: string;
  sub: string;
  accent: "emerald" | "blue" | "gold" | "violet" | "red";
}) {
  return (
    <div className={`gv-kpi gv-kpi--${accent}`}>
      <p className="gv-kpi__label">{label}</p>
      <p className="gv-kpi__value">{value}</p>
      <p className="gv-kpi__sub">{sub}</p>
    </div>
  );
}
