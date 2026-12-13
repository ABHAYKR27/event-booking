import { useState, useMemo } from "react";
import { formatCurrency, formatDate } from "../utils/formatters";

export default function AdminBookingsTable({ bookings }) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return bookings.filter((b) => {
      if (statusFilter !== "all" && b.status !== statusFilter) return false;
      if (!q) return true;
      const email = b.userId?.email?.toLowerCase() || "";
      const eventName = b.eventId?.name?.toLowerCase() || "";
      const eventCode = b.eventId?.code?.toLowerCase() || "";
      return email.includes(q) || eventName.includes(q) || eventCode.includes(q);
    });
  }, [bookings, query, statusFilter]);

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-5">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-white">All Customer Bookings</h2>
          <p className="text-xs text-slate-400">
            Showing {filtered.length} of {bookings.length} total bookings
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            type="text"
            placeholder="Filter by email or event..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-white placeholder-slate-500 focus:border-teal-500 focus:outline-none"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-white focus:border-teal-500 focus:outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="confirmed">Confirmed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-800 text-xs uppercase tracking-wider text-slate-400">
              <th className="py-3 pr-4">Customer</th>
              <th className="py-3 pr-4">Event</th>
              <th className="py-3 pr-4">Tickets</th>
              <th className="py-3 pr-4">Total Paid</th>
              <th className="py-3 pr-4">Booked At</th>
              <th className="py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-slate-500">
                  No bookings match the current filter.
                </td>
              </tr>
            ) : (
              filtered.map((b) => (
                <tr key={b._id} className="hover:bg-slate-800/40">
                  <td className="py-3 pr-4 font-medium text-slate-200">
                    {b.userId?.email || "Unknown user"}
                  </td>
                  <td className="py-3 pr-4">
                    <div className="font-medium text-white">
                      {b.eventId?.name || "Deleted Event"}
                    </div>
                    <div className="text-xs text-slate-400">
                      {b.eventId?.code ? `${b.eventId.code} · ` : ""}
                      {b.eventId?.venue || ""}
                    </div>
                  </td>
                  <td className="py-3 pr-4 text-slate-300">{b.tickets}</td>
                  <td className="py-3 pr-4 font-medium text-teal-300">
                    {formatCurrency(b.totalPrice)}
                  </td>
                  <td className="py-3 pr-4 text-xs text-slate-400">
                    {formatDate(b.bookedAt)}
                  </td>
                  <td className="py-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        b.status === "confirmed"
                          ? "bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30"
                          : "bg-rose-500/15 text-rose-300 ring-1 ring-rose-500/30"
                      }`}
                    >
                      {b.status}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
