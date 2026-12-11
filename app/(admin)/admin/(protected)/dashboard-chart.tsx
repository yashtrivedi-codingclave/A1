"use client";

interface Day { date: string; reservations: number; leads: number }

function fmt(date: string) {
  const d = new Date(date + "T12:00:00");
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function DashboardChart({ data }: { data: Day[] }) {
  const maxVal = Math.max(...data.flatMap((d) => [d.reservations, d.leads]), 1);
  const H = 80; // bar height px
  const W = 100 / data.length; // % width per column

  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--border)] bg-white p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="font-bold text-base">Last 30 Days</h2>
          <p className="text-xs text-[var(--muted-foreground)]">Reservations &amp; Leads</p>
        </div>
        <div className="flex items-center gap-4 text-xs text-[var(--muted-foreground)]">
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[var(--navy-700)]" />
            Reservations
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[var(--red-500)]" />
            Leads
          </span>
        </div>
      </div>

      <div className="relative overflow-x-auto">
        {/* Grid lines */}
        <div className="absolute inset-0 flex flex-col justify-between pointer-events-none" style={{ height: H }}>
          {[maxVal, Math.round(maxVal / 2), 0].map((v, i) => (
            <div key={i} className="flex items-center gap-1 w-full">
              <span className="text-[9px] text-[var(--silver-400)] w-5 shrink-0 text-right">{v}</span>
              <div className="flex-1 border-t border-[var(--silver-100)]" />
            </div>
          ))}
        </div>

        {/* Bars */}
        <div className="flex items-end gap-0.5 pl-6" style={{ height: H }}>
          {data.map((day) => {
            const rH = Math.round((day.reservations / maxVal) * (H - 4));
            const lH = Math.round((day.leads / maxVal) * (H - 4));
            return (
              <div
                key={day.date}
                className="relative group flex items-end gap-px flex-1 cursor-default"
                title={`${fmt(day.date)}: ${day.reservations} res, ${day.leads} leads`}
              >
                <div
                  className="bg-[var(--navy-700)] rounded-t-sm w-full transition-opacity group-hover:opacity-80"
                  style={{ height: rH || 1 }}
                />
                <div
                  className="bg-[var(--red-500)] rounded-t-sm w-full transition-opacity group-hover:opacity-80"
                  style={{ height: lH || 1 }}
                />
                {/* Tooltip */}
                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 hidden group-hover:flex flex-col items-center z-10">
                  <div className="bg-[var(--navy-900)] text-white text-[10px] px-2 py-1 rounded whitespace-nowrap">
                    {fmt(day.date)}<br />
                    {day.reservations} reservations · {day.leads} leads
                  </div>
                  <div className="border-4 border-transparent border-t-[var(--navy-900)]" />
                </div>
              </div>
            );
          })}
        </div>

        {/* X-axis labels — every ~5 days */}
        <div className="flex gap-0.5 pl-6 mt-1">
          {data.map((day, i) => (
            <div key={day.date} className="flex-1 text-center">
              {i % 5 === 0 ? (
                <span className="text-[9px] text-[var(--silver-400)]">{fmt(day.date)}</span>
              ) : null}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
