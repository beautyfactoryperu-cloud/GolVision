"use client";

import { useEffect, useRef, useState } from "react";

const STEPS = [
  "Conectando motor IA",
  "Analizando equipos y jugadores",
  "Evaluando lesiones y sanciones",
  "Cruzando cuotas con probabilidades",
  "Detectando apuestas con valor",
  "Generando ranking inteligente",
  "Sistema listo",
] as const;

const TOTAL_DURATION_MS = 4500;
const HOLD_MS = 320;
const FADE_DURATION_MS = 700;

interface GolvisionPreloaderProps {
  readonly onComplete: () => void;
}

export function GolvisionPreloader({ onComplete }: GolvisionPreloaderProps) {
  const [progress, setProgress] = useState(0);
  const [stepIndex, setStepIndex] = useState(0);
  const [fading, setFading] = useState(false);
  const rafRef = useRef(0);

  useEffect(() => {
    const startedAt = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startedAt;
      const ratio = Math.min(1, elapsed / TOTAL_DURATION_MS);
      setProgress(Math.round(ratio * 100));
      setStepIndex(
        Math.min(STEPS.length - 1, Math.floor(ratio * STEPS.length)),
      );

      if (ratio < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        setStepIndex(STEPS.length - 1);
        setProgress(100);
        window.setTimeout(() => {
          setFading(true);
          window.setTimeout(onComplete, FADE_DURATION_MS);
        }, HOLD_MS);
      }
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [onComplete]);

  return (
    <div
      className={`gv-wrap fixed inset-0 z-[9999] ${fading ? "gv-wrap--out" : ""}`}
      role="status"
      aria-live="polite"
      aria-label="Cargando Golvisión"
    >
      {/* layered backgrounds */}
      <div className="gv-bg" aria-hidden />
      <div className="gv-aurora" aria-hidden />
      <div className="gv-grid" aria-hidden />
      <div className="gv-scan-line" aria-hidden />

      {/* floating particles */}
      <div className="gv-particles" aria-hidden>
        {PARTICLES.map((p, i) => (
          <span
            key={i}
            className={`gv-particle ${p.diamond ? "gv-particle--diamond" : ""}`}
            style={
              {
                "--px": `${p.x}%`,
                "--py": `${p.y}%`,
                "--pd": `${p.delay}s`,
                "--ps": `${p.size}px`,
                "--pc": p.color,
              } as React.CSSProperties
            }
          />
        ))}
      </div>

      {/* center glass card */}
      <div className="gv-card">
        <div className="gv-card__top-glow" aria-hidden />

        {/* logo block */}
        <div className="gv-logo-block">
          <div className="gv-rings" aria-hidden>
            <span className="gv-rings__r gv-rings__r--1" />
            <span className="gv-rings__r gv-rings__r--2" />
            <span className="gv-rings__r gv-rings__r--3" />
          </div>
          <div className="gv-hexagon" aria-hidden>
            <svg viewBox="0 0 60 60" fill="none" width="60" height="60">
              <polygon
                points="30,2 56,16 56,44 30,58 4,44 4,16"
                stroke="url(#hg)"
                strokeWidth="1"
                fill="none"
              />
              <defs>
                <linearGradient id="hg" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#34d399" />
                  <stop offset="50%" stopColor="#38bdf8" />
                  <stop offset="100%" stopColor="#a78bfa" />
                </linearGradient>
              </defs>
            </svg>
          </div>
          <h1 className="gv-logo">GOLVISIÓN</h1>
          <p className="gv-tagline">Apuestas inteligentes con IA</p>
          <p className="gv-motto">
            Analizando datos.&nbsp; Detectando valor.&nbsp; Tomando ventaja.
          </p>
        </div>

        {/* divider */}
        <div className="gv-divider" aria-hidden>
          <span className="gv-divider__line" />
          <span className="gv-divider__dot" />
          <span className="gv-divider__line" />
        </div>

        {/* step list */}
        <ul className="gv-steps" aria-label="Pasos de carga">
          {STEPS.map((step, i) => {
            const done = i < stepIndex;
            const current = i === stepIndex;
            return (
              <li
                key={step}
                className={`gv-step ${done ? "gv-step--done" : ""} ${current ? "gv-step--current" : ""}`}
              >
                <span className="gv-step__icon" aria-hidden>
                  {done ? (
                    <CheckIcon />
                  ) : current ? (
                    <span className="gv-step__spinner" />
                  ) : (
                    <span className="gv-step__dot" />
                  )}
                </span>
                <span className="gv-step__label">{step}</span>
              </li>
            );
          })}
        </ul>

        {/* progress */}
        <div className="gv-progress-block">
          <div className="gv-progress-header">
            <span className="gv-progress-label">Motor IA</span>
            <span className="gv-progress-pct">{progress}%</span>
          </div>
          <div className="gv-bar">
            <div className="gv-bar__fill" style={{ width: `${progress}%` }} />
            <div className="gv-bar__shimmer" style={{ left: `${Math.max(0, progress - 12)}%` }} />
          </div>
        </div>
      </div>
    </div>
  );
}

function CheckIcon() {
  return (
    <svg
      className="gv-step__check"
      viewBox="0 0 12 12"
      fill="none"
      width="12"
      height="12"
    >
      <polyline
        points="1.5,6 4.5,9 10.5,3"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const PARTICLES = [
  { x: 8,  y: 14, delay: 0,    size: 3, color: "#34d399", diamond: false },
  { x: 22, y: 78, delay: 0.6,  size: 2, color: "#38bdf8", diamond: true  },
  { x: 40, y: 28, delay: 1.1,  size: 4, color: "#34d399", diamond: false },
  { x: 58, y: 85, delay: 0.3,  size: 2, color: "#a78bfa", diamond: true  },
  { x: 72, y: 18, delay: 1.5,  size: 3, color: "#38bdf8", diamond: false },
  { x: 85, y: 60, delay: 0.8,  size: 2, color: "#34d399", diamond: false },
  { x: 92, y: 35, delay: 2.0,  size: 2, color: "#fbbf24", diamond: true  },
  { x: 14, y: 55, delay: 1.3,  size: 2, color: "#38bdf8", diamond: false },
  { x: 50, y: 8,  delay: 0.5,  size: 3, color: "#34d399", diamond: true  },
  { x: 30, y: 92, delay: 1.8,  size: 2, color: "#a78bfa", diamond: false },
  { x: 78, y: 72, delay: 0.2,  size: 3, color: "#34d399", diamond: false },
  { x: 62, y: 48, delay: 2.2,  size: 2, color: "#38bdf8", diamond: true  },
  { x: 95, y: 88, delay: 0.9,  size: 2, color: "#fbbf24", diamond: false },
  { x: 5,  y: 70, delay: 1.6,  size: 3, color: "#34d399", diamond: true  },
  { x: 48, y: 65, delay: 2.4,  size: 2, color: "#38bdf8", diamond: false },
] as const;
