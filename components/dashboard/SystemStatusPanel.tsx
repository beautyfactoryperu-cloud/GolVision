import type { SystemStatus } from "@/lib/dashboard";

interface SystemStatusPanelProps {
  status: SystemStatus;
}

export function SystemStatusPanel({ status }: SystemStatusPanelProps) {
  const phaseLabels: Record<SystemStatus["phase"], string> = {
    pre_tournament: "Pre-torneo",
    group_stage: "Fase de grupos",
    knockout: "Eliminatorias",
  };

  return (
    <section className="rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
      <h2 className="text-sm font-medium uppercase tracking-wide text-zinc-500">
        Estado del sistema
      </h2>
      <dl className="mt-3 grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
        <Stat label="Fase" value={phaseLabels[status.phase]} />
        <Stat label="Selecciones" value={String(status.teamsLoaded)} />
        <Stat label="Partidos" value={String(status.matchesLoaded)} />
        <Stat
          label="Análisis activos"
          value={String(status.activeAnalyses)}
        />
        <Stat
          label="Errores registrados"
          value={String(status.recordedErrors)}
        />
        <Stat label="Modelo" value={status.modelVersion} mono />
        <Stat
          label="Actualizado"
          value={new Date(status.lastUpdated).toLocaleTimeString("es-ES")}
        />
      </dl>
    </section>
  );
}

function Stat({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div>
      <dt className="text-xs text-zinc-500">{label}</dt>
      <dd className={`mt-0.5 font-medium ${mono ? "font-mono text-xs" : ""}`}>
        {value}
      </dd>
    </div>
  );
}
