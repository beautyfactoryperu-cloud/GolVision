import Link from "next/link";

interface TopBarProps {
  matchCount?: number;
  picksCount?: number;
}

export function TopBar({ matchCount = 0, picksCount = 0 }: TopBarProps) {
  const now = new Date();
  const dateStr = now.toLocaleDateString("es-ES", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <header className="gv-topbar">
      <div className="gv-topbar__left">
        <span className="gv-topbar__date">{dateStr}</span>
      </div>

      <div className="gv-topbar__right">
        {/* System status pills */}
        <div className="gv-topbar__pills">
          <div className="gv-pill gv-pill--green">
            <span className="gv-status-dot gv-status-dot--sm" />
            Motor IA Online
          </div>
          <div className="gv-pill">
            <span className="gv-pill__icon">◈</span>
            {matchCount} partidos
          </div>
          <div className="gv-pill">
            <span className="gv-pill__icon gv-text-emerald">◆</span>
            {picksCount} picks activos
          </div>
        </div>

        {/* Admin link */}
        <Link href="/admin" className="gv-topbar__btn">
          <span>+</span>
          <span>Manual</span>
        </Link>
      </div>
    </header>
  );
}
