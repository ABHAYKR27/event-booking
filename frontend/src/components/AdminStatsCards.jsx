import { formatCurrency, formatDate } from "../utils/formatters";

export default function AdminStatsCards({ stats, onQuickAddSeats }) {
  if (!stats) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((n) => (
          <div
            key={n}
            className="h-28 animate-pulse rounded-xl border border-slate-800 bg-slate-900/60"
          />
        ))}
      </div>
    );
  }

  const cards = [
    {
      label: "Confirmed Revenue",
      value: formatCurrency(stats.totalRevenue),
      sub: `${stats.ticketsSold} tickets sold`,
      accent: "text-teal-400",
    },
    {
      label: "Confirmed Bookings",
      value: stats.confirmedBookings,
      sub: `${stats.cancelledBookings} cancelled`,
      accent: "text-sky-400",
    },
    {
      label: "Upcoming Events",
      value: stats.upcomingEventsCount,
      sub: `${stats.totalEvents} total events`,
      accent: "text-amber-400",
    },
    {
      label: "Registered Customers",
      value: stats.totalCustomers,
      sub: "Active customer accounts",
      accent: "text-emerald-400",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <div
            key={card.label}
            className="rounded-xl border border-slate-800 bg-slate-900/80 p-5 shadow-sm"
          >
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
              {card.label}
            </p>
            <p className={`mt-2 text-2xl font-bold tracking-tight ${card.accent}`}>
              {card.value}
            </p>
            <p className="mt-1 text-xs text-slate-500">{card.sub}</p>
          </div>
        ))}
      </div>

      {stats.lowSeatEvents?.length > 0 && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-amber-300">
              Low-Seat Alerts ({stats.lowSeatEvents.length})
            </h3>
            <span className="text-xs text-amber-200/70">10 or fewer seats left</span>
          </div>
          <div className="mt-3 grid grid-cols-1 gap-2.5 md:grid-cols-2">
            {stats.lowSeatEvents.map((ev) => (
              <div
                key={ev._id}
                className="flex items-center justify-between rounded-lg border border-amber-500/20 bg-slate-950/70 px-3.5 py-2.5 text-sm"
              >
                <div>
                  <p className="font-medium text-white">{ev.name}</p>
                  <p className="text-xs text-slate-400">
                    {ev.code} · {formatDate(ev.starts)} ·{" "}
                    <span className="font-semibold text-amber-300">
                      {ev.seats} seats left
                    </span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onQuickAddSeats(ev, 10)}
                  className="rounded-md bg-amber-500/20 px-2.5 py-1 text-xs font-semibold text-amber-200 transition hover:bg-amber-500 hover:text-slate-950"
                >
                  +10 Seats
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
