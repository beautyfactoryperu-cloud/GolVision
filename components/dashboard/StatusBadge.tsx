import type { MatchStatus } from "@/types";

const STATUS_LABELS: Record<MatchStatus, string> = {
  scheduled: "Programado",
  live: "En vivo",
  halftime: "Descanso",
  finished: "Finalizado",
  postponed: "Postpuesto",
  cancelled: "Cancelado",
};

const STATUS_BADGE: Record<MatchStatus, string> = {
  scheduled: "gv-badge--upcoming",
  live: "gv-badge--live",
  halftime: "gv-badge--live",
  finished: "gv-badge--finished",
  postponed: "gv-badge--postponed",
  cancelled: "gv-badge--postponed",
};

export function StatusBadge({ status }: { status: MatchStatus }) {
  return (
    <span className={`gv-badge ${STATUS_BADGE[status]}`}>
      {status === "live" || status === "halftime" ? "● " : ""}
      {STATUS_LABELS[status]}
    </span>
  );
}
