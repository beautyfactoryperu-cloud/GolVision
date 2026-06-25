import Link from "next/link";
import type { AdminFormOptions } from "@/lib/admin-data";

interface AdminActivityPanelProps {
  options: AdminFormOptions;
}

export function AdminActivityPanel({ options }: AdminActivityPanelProps) {
  return (
    <aside style={{ display: "flex", flexDirection: "column", gap: "1rem", position: "sticky", top: "5rem", alignSelf: "start" }}>
      {/* Back link */}
      <Link href="/" className="gv-btn gv-btn--secondary" style={{ justifyContent: "center", width: "100%", textDecoration: "none" }}>
        ← Volver al dashboard
      </Link>

      <ActivityFeed
        title="Actividad reciente"
        icon="▣"
        items={options.recentActivity.map((e) => ({
          id: e.id,
          primary: e.summary,
          secondary: new Date(e.recordedAt).toLocaleString("es-ES"),
        }))}
        emptyText="Sin actividad aún."
      />

      <ActivityFeed
        title="Errores registrados"
        icon="⚠"
        accent="red"
        items={options.errors.map((e) => ({
          id: e.id,
          primary: e.matchLabel,
          secondary: e.errorReason,
        }))}
        emptyText="Sin errores adicionales."
      />

      <ActivityFeed
        title="Lesiones / noticias"
        icon="◆"
        accent="gold"
        items={options.injuriesNews.map((item) => ({
          id: item.id,
          primary: `${item.type === "injury" ? "🩹 Lesión" : "📰 Noticia"}: ${item.title}`,
          secondary: `${item.teamName}${item.playerName ? ` · ${item.playerName}` : ""}`,
        }))}
        emptyText="Sin entradas."
      />

      {options.tacticalNotes.length > 0 && (
        <ActivityFeed
          title="Notas tácticas"
          icon="◈"
          accent="blue"
          items={options.tacticalNotes.map((note) => ({
            id: note.id,
            primary: note.title,
            secondary: note.matchLabel,
          }))}
        />
      )}
    </aside>
  );
}

function ActivityFeed({
  title,
  icon,
  accent,
  items,
  emptyText,
}: {
  title: string;
  icon: string;
  accent?: "red" | "gold" | "blue";
  items: readonly { id: string; primary: string; secondary: string }[];
  emptyText?: string;
}) {
  const accentColors = {
    red:  { text: "var(--gv-red)",    bg: "rgba(248,113,113,0.08)", border: "rgba(248,113,113,0.2)" },
    gold: { text: "var(--gv-gold)",   bg: "rgba(251,191,36,0.08)",  border: "rgba(251,191,36,0.2)" },
    blue: { text: "var(--gv-blue)",   bg: "rgba(56,189,248,0.08)",  border: "rgba(56,189,248,0.2)" },
  };
  const col = accent ? accentColors[accent] : null;

  return (
    <div style={{
      background: "var(--gv-surface)",
      border: `1px solid ${col?.border ?? "var(--gv-border)"}`,
      borderRadius: "0.75rem",
      overflow: "hidden",
    }}>
      <div style={{
        padding: "0.75rem 1rem",
        borderBottom: "1px solid var(--gv-border)",
        display: "flex",
        alignItems: "center",
        gap: "0.375rem",
        background: col?.bg,
      }}>
        <span style={{ fontSize: "0.625rem", color: col?.text ?? "var(--gv-text-3)" }}>{icon}</span>
        <p style={{ fontSize: "0.6875rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: col?.text ?? "var(--gv-text-3)" }}>
          {title}
        </p>
        <span style={{ marginLeft: "auto", fontSize: "0.625rem", color: "var(--gv-text-3)" }}>
          {items.length}
        </span>
      </div>

      {items.length === 0 && emptyText ? (
        <p style={{ padding: "0.75rem 1rem", fontSize: "0.75rem", color: "var(--gv-text-3)" }}>
          {emptyText}
        </p>
      ) : (
        <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
          {items.map((item, i) => (
            <li
              key={item.id}
              style={{
                padding: "0.625rem 1rem",
                borderBottom: i < items.length - 1 ? "1px solid var(--gv-border)" : "none",
              }}
            >
              <p style={{ fontSize: "0.75rem", fontWeight: 600, color: "var(--gv-text-1)", lineHeight: 1.4 }}>
                {item.primary}
              </p>
              <p style={{ fontSize: "0.625rem", color: "var(--gv-text-3)", marginTop: "0.125rem" }}>
                {item.secondary}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
