import { getAdminFormOptions } from "@/lib/admin-data";
import { ManualInputForms } from "@/components/admin/ManualInputForms";
import { AdminActivityPanel } from "@/components/admin/AdminActivityPanel";
import { TopBar } from "@/components/layout/TopBar";

export const metadata = {
  title: "Registro Manual — Golvisión",
  description: "Formularios para alimentar datos del Mundial 2026",
};

const ADMIN_TABS = [
  { id: "forms", label: "Formularios", icon: "✦" },
  { id: "activity", label: "Actividad", icon: "▣" },
  { id: "errors", label: "Errores", icon: "⚠" },
  { id: "injuries", label: "Lesiones", icon: "◆" },
  { id: "notes", label: "Notas tácticas", icon: "◈" },
] as const;

export default async function AdminPage() {
  const options = await getAdminFormOptions();

  return (
    <div style={{ display: "flex", flexDirection: "column", minHeight: "100%" }}>
      <TopBar />

      {/* Page header */}
      <div style={{
        padding: "1.5rem 1.75rem 0",
        borderBottom: "1px solid var(--gv-border)",
        background: "var(--gv-surface)",
      }}>
        <p style={{ fontSize: "0.625rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em", color: "var(--gv-emerald)", marginBottom: "0.25rem" }}>
          Registro manual
        </p>
        <h1 style={{ fontSize: "1.25rem", fontWeight: 800, color: "var(--gv-text-1)", letterSpacing: "-0.02em" }}>
          Entrada de datos
        </h1>
        <p style={{ fontSize: "0.8125rem", color: "var(--gv-text-3)", marginTop: "0.25rem", marginBottom: "1rem" }}>
          Partidos · Cuotas · Resultados · Errores · Lesiones · Notas — sin APIs externas
        </p>

        {/* tab bar */}
        <div className="gv-tab-bar" style={{ padding: 0, borderBottom: "none" }}>
          {ADMIN_TABS.map((tab) => (
            <span key={tab.id} className={`gv-tab ${tab.id === "forms" ? "gv-tab--active" : ""}`}>
              <span className="gv-tab__icon">{tab.icon}</span>
              {tab.label}
            </span>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="gv-admin-content">
        <div style={{ display: "grid", gridTemplateColumns: "1fr 320px", gap: "1.75rem" }}>
          <ManualInputForms options={options} />
          <AdminActivityPanel options={options} />
        </div>
      </div>
    </div>
  );
}
