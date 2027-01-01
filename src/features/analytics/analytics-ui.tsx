import type { ReactNode } from "react";

// PayPals-style stat tile: label + icon chip, big value, optional hint.
export function StatCard({
  label,
  value,
  hint,
  icon,
  chip = "accent",
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon: ReactNode;
  chip?: "accent" | "teal";
}) {
  return (
    <div className="card p-5 transition hover:shadow-md">
      <div className="mb-4 flex items-center justify-between gap-2">
        <h3 className="text-sm font-medium text-muted">{label}</h3>
        <span
          className={`rounded-lg p-2 ${
            chip === "teal" ? "bg-primary-dark/10 text-primary-dark" : "bg-accent/30 text-primary"
          }`}
        >
          {icon}
        </span>
      </div>
      <p className="truncate text-2xl font-bold text-ink">{value}</p>
      {hint ? <p className="mt-1 text-xs text-muted">{hint}</p> : null}
    </div>
  );
}

// Gradient hero card (headline metric).
export function HeroCard({
  label,
  value,
  hint,
  icon,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon: ReactNode;
}) {
  return (
    <div className="rounded-2xl bg-gradient-to-br from-primary to-primary-dark p-6 text-white shadow-lg">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="font-medium text-white/90">{label}</h3>
        <span className="rounded-lg bg-white/20 p-2">{icon}</span>
      </div>
      <p className="text-4xl font-bold tracking-tight">{value}</p>
      {hint ? <p className="mt-2 text-sm text-white/80">{hint}</p> : null}
    </div>
  );
}

// White card with an icon-chip header, for wrapping a chart or table.
export function PanelCard({
  title,
  icon,
  children,
}: {
  title: string;
  icon?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="card p-6">
      <h3 className="mb-5 flex items-center gap-2 text-lg font-bold text-ink">
        {icon}
        {title}
      </h3>
      {children}
    </section>
  );
}
