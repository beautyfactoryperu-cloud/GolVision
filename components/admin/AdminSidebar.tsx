import Link from "next/link";
import type { AdminFormOptions } from "@/lib/admin-data";

interface AdminSidebarProps {
  options: AdminFormOptions;
}

export function AdminSidebar({ options }: AdminSidebarProps) {
  return (
    <aside className="space-y-6 lg:sticky lg:top-6 lg:self-start">
      <div className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950">
        <Link
          href="/"
          className="inline-flex w-full items-center justify-center rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-900"
        >
          ← Volver al dashboard
        </Link>
      </div>

      <FeedSection
        title="Últimos datos añadidos"
        items={options.recentActivity.map((entry) => ({
          id: entry.id,
          primary: entry.summary,
          secondary: new Date(entry.recordedAt).toLocaleString("es-ES"),
        }))}
        empty="Sin actividad aún."
      />

      <FeedSection
        title="Errores registrados"
        items={options.errors.map((err) => ({
          id: err.id,
          primary: err.matchLabel,
          secondary: err.errorReason,
        }))}
        empty="Sin errores adicionales."
      />

      <FeedSection
        title="Lesiones / noticias"
        items={options.injuriesNews.map((item) => ({
          id: item.id,
          primary: `${item.type === "injury" ? "Lesión" : "Noticia"}: ${item.title}`,
          secondary: `${item.teamName}${item.playerName ? ` · ${item.playerName}` : ""}`,
        }))}
        empty="Sin entradas."
      />

      {options.tacticalNotes.length > 0 && (
        <FeedSection
          title="Notas tácticas"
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

function FeedSection({
  title,
  items,
  empty,
}: {
  title: string;
  items: readonly { id: string; primary: string; secondary: string }[];
  empty?: string;
}) {
  return (
    <section className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950">
      <h2 className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
        {title}
      </h2>
      {items.length === 0 && empty ? (
        <p className="mt-2 text-xs text-zinc-400">{empty}</p>
      ) : (
        <ul className="mt-2">
          {items.map((item) => (
            <li
              key={item.id}
              className="border-b border-zinc-100 py-2 text-xs last:border-0 dark:border-zinc-800"
            >
              <span className="font-medium">{item.primary}</span>
              <p className="text-zinc-500">{item.secondary}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
