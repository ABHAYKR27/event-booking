import { useState, useEffect } from "react";
import { formatCurrency, formatDate, hasStarted } from "../utils/formatters";
import { apiRequest } from "../services/api";

function EventCard({ event, onBook }) {
  const [tickets, setTickets] = useState("1");
  const soldOut = event.seats === 0;
  const started = hasStarted(event);

  function submit(e) {
    e.preventDefault();
    onBook(event, Number(tickets));
  }

  return (
    <article className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900/80 p-5 transition hover:border-teal-500/40">
      <div>
        <div className="flex items-start justify-between gap-2">
          <span className="rounded-md bg-teal-500/15 px-2.5 py-1 text-xs font-semibold text-teal-300">
            {event.category}
          </span>
          <span className="font-mono text-xs text-slate-500">{event.code}</span>
        </div>

        <h2 className="mt-3 text-lg font-bold text-white">{event.name}</h2>
        <p className="mt-1 text-sm text-slate-400">{event.venue}</p>
        <p className="mt-0.5 text-xs text-slate-500">{formatDate(event.starts)}</p>
      </div>

      <div className="mt-5 border-t border-slate-800 pt-4">
        <div className="mb-3 flex items-baseline justify-between">
          <span className="text-lg font-bold text-white">
            {formatCurrency(event.price)}
            <span className="text-xs font-normal text-slate-400"> / ticket</span>
          </span>
          <span
            className={`text-xs font-medium ${
              soldOut
                ? "text-rose-400"
                : event.seats <= 10
                ? "text-amber-300"
                : "text-emerald-400"
            }`}
          >
            {soldOut ? "Sold out" : `${event.seats} seats left`}
          </span>
        </div>

        <form onSubmit={submit} className="flex items-center gap-2">
          <input
            type="number"
            min="1"
            max={event.seats}
            required
            disabled={soldOut || started}
            value={tickets}
            onChange={(e) => setTickets(e.target.value)}
            aria-label="Tickets"
            className="w-20 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-teal-500 focus:outline-none disabled:opacity-40"
          />
          <button
            disabled={soldOut || started}
            className="flex-1 rounded-lg bg-teal-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-teal-400 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-500"
          >
            {soldOut ? "Sold Out" : started ? "Started" : "Book Tickets"}
          </button>
        </form>
      </div>
    </article>
  );
}

export default function EventsPage({ events, token, onBook }) {
  const [visible, setVisible] = useState(events);
  const [error, setError] = useState("");

  useEffect(() => {
    setVisible(events);
  }, [events]);

  async function search(e) {
    e.preventDefault();
    setError("");
    const values = Object.fromEntries(new FormData(e.currentTarget));
    const params = new URLSearchParams();
    for (const [key, val] of Object.entries(values)) {
      if (val && val.trim()) params.set(key, val.trim());
    }

    try {
      const query = params.toString();
      const results = await apiRequest(
        query ? `/api/events/search?${query}` : "/api/events",
        { token }
      );
      setVisible(results);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Upcoming Events</h1>
        <p className="text-sm text-slate-400">
          Filter by name, venue, category, date range, or ticket price
        </p>
      </div>

      <form
        onSubmit={search}
        onReset={() => {
          setError("");
          setVisible(events);
        }}
        className="grid grid-cols-1 gap-3 rounded-xl border border-slate-800 bg-slate-900/80 p-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <input
          name="name"
          placeholder="Event name..."
          className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-teal-500 focus:outline-none"
        />
        <input
          name="venue"
          placeholder="Venue..."
          className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-teal-500 focus:outline-none"
        />
        <input
          name="category"
          placeholder="Category..."
          className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-teal-500 focus:outline-none"
        />
        <div className="grid grid-cols-2 gap-2">
          <input
            name="min"
            type="number"
            min="0"
            step="0.01"
            placeholder="Min ₹"
            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-teal-500 focus:outline-none"
          />
          <input
            name="max"
            type="number"
            min="0"
            step="0.01"
            placeholder="Max ₹"
            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-teal-500 focus:outline-none"
          />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-400">From:</span>
          <input
            name="from"
            type="date"
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-teal-500 focus:outline-none"
          />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-400">To:</span>
          <input
            name="to"
            type="date"
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-teal-500 focus:outline-none"
          />
        </div>
        <div className="flex gap-2 lg:col-span-2">
          <button className="flex-1 rounded-lg bg-teal-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-teal-400">
            Search Events
          </button>
          <button
            type="reset"
            className="rounded-lg border border-slate-700 px-4 py-2 text-sm font-medium text-slate-300 transition hover:bg-slate-800"
          >
            Clear
          </button>
        </div>
      </form>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300"
        >
          {error}
        </div>
      )}

      {visible.length === 0 ? (
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 py-12 text-center text-slate-400">
          No matching upcoming events found.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {visible.map((event) => (
            <EventCard key={event._id} event={event} onBook={onBook} />
          ))}
        </div>
      )}
    </div>
  );
}
