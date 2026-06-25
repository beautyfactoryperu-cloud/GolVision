"use client";

import { useState, useCallback, useRef } from "react";
import type { GeneratedReport, ReportFormat } from "@/lib/messaging";

// ── Props ─────────────────────────────────────────────────────────────────────

interface Props {
  reports: Record<ReportFormat, GeneratedReport>;
}

// ── Format tabs config ────────────────────────────────────────────────────────

const FORMATS: {
  id: ReportFormat;
  label: string;
  icon: string;
  desc: string;
}[] = [
  {
    id:    "full",
    label: "Reporte completo",
    icon:  "◆",
    desc:  "Informe completo con todos los picks, ranking y resumen del sistema.",
  },
  {
    id:    "compact",
    label: "Picks rápidos",
    icon:  "▲",
    desc:  "Resumen compacto de una línea por pick. Ideal para grupos o canales.",
  },
  {
    id:    "brief",
    label: "Informe premium",
    icon:  "◈",
    desc:  "Un pick principal + contexto + mercados complementarios. Para clientes premium.",
  },
];

// ── Copy states ───────────────────────────────────────────────────────────────

type CopyState = "idle" | "copied" | "error";

// ── Main component ────────────────────────────────────────────────────────────

export function PickReportPanel({ reports }: Props) {
  const [activeFormat, setActiveFormat] = useState<ReportFormat>("compact");
  const [copyState, setCopyState]       = useState<CopyState>("idle");
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const currentReport = reports[activeFormat];

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(currentReport.text);
      setCopyState("copied");
    } catch {
      setCopyState("error");
    } finally {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      timeoutRef.current = setTimeout(() => setCopyState("idle"), 2500);
    }
  }, [currentReport.text]);

  return (
    <div className="gv-report-panel">
      {/* ── Panel header ── */}
      <div className="gv-report-panel__header">
        <div>
          <span className="gv-intel-eyebrow">Módulo de reportes · Compartir</span>
          <h2 className="gv-report-panel__title">Generador de mensajes</h2>
        </div>
        <div className="gv-report-panel__meta">
          <span className="gv-report-panel__chars">
            {currentReport.characterCount.toLocaleString("es-ES")} caracteres
            · {currentReport.lineCount} líneas
          </span>
          <CopyButton state={copyState} onClick={handleCopy} />
        </div>
      </div>

      {/* ── Format tabs ── */}
      <div className="gv-report-tabs">
        {FORMATS.map((f) => (
          <button
            key={f.id}
            onClick={() => {
              setActiveFormat(f.id);
              setCopyState("idle");
            }}
            className={`gv-report-tab ${activeFormat === f.id ? "gv-report-tab--active" : ""}`}
          >
            <span className="gv-report-tab__icon">{f.icon}</span>
            <span className="gv-report-tab__label">{f.label}</span>
          </button>
        ))}
      </div>

      {/* ── Format description ── */}
      <div className="gv-report-desc">
        <p>{FORMATS.find((f) => f.id === activeFormat)?.desc}</p>
      </div>

      {/* ── Preview ── */}
      <div className="gv-report-preview-wrap">
        <div className="gv-report-preview-bar">
          <span className="gv-report-preview-bar__dot gv-report-preview-bar__dot--red" />
          <span className="gv-report-preview-bar__dot gv-report-preview-bar__dot--gold" />
          <span className="gv-report-preview-bar__dot gv-report-preview-bar__dot--green" />
          <span className="gv-report-preview-bar__label">
            {currentReport.title}
          </span>
        </div>
        <pre className="gv-report-pre">{currentReport.text}</pre>
      </div>

      {/* ── Bottom action bar ── */}
      <div className="gv-report-actions">
        <p className="gv-report-actions__hint">
          Selecciona el formato y copia el texto listo para compartir.
        </p>
        <CopyButton state={copyState} onClick={handleCopy} large />
      </div>
    </div>
  );
}

// ── Copy button ───────────────────────────────────────────────────────────────

function CopyButton({
  state,
  onClick,
  large = false,
}: {
  state: CopyState;
  onClick: () => void;
  large?: boolean;
}) {
  const labels: Record<CopyState, string> = {
    idle:   "Copiar texto",
    copied: "¡Copiado! ✓",
    error:  "Error — reintenta",
  };
  const colors: Record<CopyState, string> = {
    idle:   "",
    copied: "gv-copy-btn--copied",
    error:  "gv-copy-btn--error",
  };

  return (
    <button
      onClick={onClick}
      className={`gv-copy-btn ${large ? "gv-copy-btn--large" : ""} ${colors[state]}`}
      aria-label="Copiar reporte al portapapeles"
    >
      {state === "idle"   && <IconCopy />}
      {state === "copied" && <span style={{ fontSize: "0.75rem" }}>✓</span>}
      {state === "error"  && <span style={{ fontSize: "0.75rem" }}>✕</span>}
      {labels[state]}
    </button>
  );
}

function IconCopy() {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="9" y="9" width="13" height="13" rx="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  );
}
