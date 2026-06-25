"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV = [
  { href: "/", label: "Dashboard", icon: "⬡" },
  { href: "/matches", label: "Partidos", icon: "◈" },
  { href: "/ranking", label: "Ranking IA", icon: "▲" },
  { href: "/value-bets", label: "Value Bets", icon: "◆" },
  { href: "/engine", label: "Motor IA", icon: "⬡" },
  { href: "/stats", label: "Estadísticas", icon: "▣" },
  { href: "/admin", label: "Registro Manual", icon: "✦" },
  { href: "/errors", label: "Memoria de Errores", icon: "⚠" },
] as const;

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="gv-sidebar">
      {/* Logo */}
      <div className="gv-sidebar__logo">
        <div className="gv-sidebar__logo-mark">
          <svg viewBox="0 0 24 24" fill="none" width="22" height="22">
            <polygon
              points="12,1 21,6.5 21,17.5 12,23 3,17.5 3,6.5"
              stroke="url(#sl)"
              strokeWidth="1.5"
              fill="none"
            />
            <defs>
              <linearGradient id="sl" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#34d399" />
                <stop offset="100%" stopColor="#38bdf8" />
              </linearGradient>
            </defs>
          </svg>
        </div>
        <div>
          <span className="gv-sidebar__logo-name">Golvisión</span>
          <span className="gv-sidebar__logo-tag">Motor IA · Mundial 2026</span>
        </div>
      </div>

      {/* Status dot */}
      <div className="gv-sidebar__status">
        <span className="gv-status-dot" />
        <span className="gv-sidebar__status-text">Sistema activo</span>
      </div>

      {/* Nav */}
      <nav className="gv-sidebar__nav" aria-label="Navegación principal">
        {NAV.map(({ href, label, icon }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              className={`gv-nav-item ${active ? "gv-nav-item--active" : ""}`}
              aria-current={active ? "page" : undefined}
            >
              <span className="gv-nav-item__icon" aria-hidden>{icon}</span>
              <span className="gv-nav-item__label">{label}</span>
              {active && <span className="gv-nav-item__bar" aria-hidden />}
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="gv-sidebar__footer">
        <div className="gv-sidebar__footer-model">
          <span className="gv-sidebar__footer-label">Modelo</span>
          <span className="gv-sidebar__footer-value">v0.4 · rules+memory</span>
        </div>
        <div className="gv-sidebar__footer-model mt-1">
          <span className="gv-sidebar__footer-label">Picks activos</span>
          <span className="gv-sidebar__footer-value gv-text-emerald">12</span>
        </div>
      </div>
    </aside>
  );
}
