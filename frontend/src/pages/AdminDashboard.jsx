import { useState, useEffect, useCallback } from "react";
import { apiRequest, adminService } from "../services/api";
import {
  formatCurrency,
  formatDate,
  toLocalDateTimeInput,
} from "../utils/formatters";
import AdminStatsCards from "../components/AdminStatsCards";
import AdminBookingsTable from "../components/AdminBookingsTable";

export default function AdminDashboard({ events, token, onRefresh }) {
  const [activeTab, setActiveTab] = useState("overview");
  const [editing, setEditing] = useState(null);
  const [stats, setStats] = useState(null);
  const [allBookings, setAllBookings] = useState([]);
  const [message, setMessage] = useState({ type: "", text: "" });

  const loadAdminData = useCallback(async () => {
    try {
      const [statsData, bookingsData] = await Promise.all([
        adminService.getStats(token),
        adminService.getAllBookings(token),
      ]);
      setStats(statsData);
      setAllBookings(bookingsData);
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    }
  }, [token]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData, events]);

  async function saveEvent(e) {
    e.preventDefault();
    setMessage({ type: "", text: "" });
    const form = e.currentTarget;
    const fields = new FormData(form);

    const payload = {
      code: fields.get("code").trim().toUpperCase(),
      name: fields.get("name").trim(),
      venue: fields.get("venue").trim(),
      category: fields.get("category").trim(),
      starts: new Date(fields.get("starts")).toISOString(),
      price: Number(fields.get("price")),
      seats: Number(fields.get("seats")),
    };

    try {
      if (editing) {
        await apiRequest(`/api/events/${editing._id}`, {
          method: "PUT",
          token,
          body: payload,
        });
      } else {
        await apiRequest("/api/events", {
          method: "POST",
          token,
          body: payload,
        });
      }
      await Promise.all([onRefresh(), loadAdminData()]);
      form.reset();
      setEditing(null);
      setMessage({
        type: "success",
        text: editing ? "Event updated successfully." : "New event created.",
      });
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    }
  }

  async function removeEvent(event) {
    if (!window.confirm(`Delete "${event.name}"?`)) return;
    setMessage({ type: "", text: "" });
    try {
      await apiRequest(`/api/events/${event._id}`, {
        method: "DELETE",
        token,
      });
      await Promise.all([onRefresh(), loadAdminData()]);
      if (editing?._id === event._id) setEditing(null);
      setMessage({ type: "success", text: "Event deleted." });
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    }
  }

  async function addSeats(event, extraSeats) {
    setMessage({ type: "", text: "" });
    try {
      await apiRequest(`/api/events/${event._id}/add-seats`, {
        method: "POST",
        token,
        body: { seats: extraSeats },
      });
      await Promise.all([onRefresh(), loadAdminData()]);
      setMessage({
        type: "success",
        text: `Added ${extraSeats} seats to ${event.name}.`,
      });
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    }
  }

  const tabs = [
    { id: "overview", label: "Overview & Analytics" },
    { id: "events", label: `Manage Events (${events.length})` },
    { id: "bookings", label: `All Bookings (${allBookings.length})` },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-white">Admin Control Center</h1>
          <p className="text-sm text-slate-400">
            Monitor revenue, manage event inventory, and audit customer bookings
          </p>
        </div>

        <div className="flex flex-wrap gap-2 rounded-xl border border-slate-800 bg-slate-900 p-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                activeTab === tab.id
                  ? "bg-teal-500 text-slate-950"
                  : "text-slate-300 hover:bg-slate-800 hover:text-white"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {message.text && (
        <div
          role="status"
          className={`rounded-lg border px-4 py-3 text-sm ${
            message.type === "error"
              ? "border-rose-500/30 bg-rose-500/10 text-rose-300"
              : "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
          }`}
        >
          {message.text}
        </div>
      )}

      {activeTab === "overview" && (
        <div className="space-y-6">
          <AdminStatsCards stats={stats} onQuickAddSeats={addSeats} />
          <AdminBookingsTable bookings={allBookings.slice(0, 8)} />
        </div>
      )}

      {activeTab === "events" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            key={editing?._id ?? "new"}
            onSubmit={saveEvent}
            className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/80 p-5 lg:col-span-5"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-white">
                {editing ? "Edit Event" : "Create New Event"}
              </h2>
              {editing && (
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="text-xs text-slate-400 hover:text-white"
                >
                  Cancel edit
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs text-slate-400">Event Code</label>
                <input
                  name="code"
                  required
                  placeholder="TECH-2026"
                  defaultValue={editing?.code}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white uppercase focus:border-teal-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-400">Category</label>
                <input
                  name="category"
                  required
                  placeholder="Conference"
                  defaultValue={editing?.category}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-teal-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs text-slate-400">Event Name</label>
              <input
                name="name"
                required
                placeholder="Full-Stack Developer Summit"
                defaultValue={editing?.name}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-teal-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs text-slate-400">Venue</label>
              <input
                name="venue"
                required
                placeholder="Convention Center, Bengaluru"
                defaultValue={editing?.venue}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-teal-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs text-slate-400">Start Date & Time</label>
              <input
                name="starts"
                type="datetime-local"
                required
                defaultValue={toLocalDateTimeInput(editing?.starts)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-teal-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs text-slate-400">Price (₹)</label>
                <input
                  name="price"
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  defaultValue={editing?.price}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-teal-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-400">
                  Initial Seats
                </label>
                <input
                  name="seats"
                  type="number"
                  min="1"
                  required
                  disabled={Boolean(editing)}
                  defaultValue={editing?.seats}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-teal-500 focus:outline-none disabled:opacity-40"
                />
              </div>
            </div>

            <button className="w-full rounded-lg bg-teal-500 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-teal-400">
              {editing ? "Save Changes" : "Publish Event"}
            </button>
          </form>

          <div className="space-y-3 lg:col-span-7">
            {events.length === 0 ? (
              <div className="rounded-xl border border-slate-800 bg-slate-900/50 py-12 text-center text-slate-400">
                No upcoming events found. Create one using the form.
              </div>
            ) : (
              events.map((event) => (
                <article
                  key={event._id}
                  className="rounded-xl border border-slate-800 bg-slate-900/80 p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-teal-400">
                          {event.code}
                        </span>
                        <span className="rounded bg-slate-800 px-2 py-0.5 text-xs text-slate-300">
                          {event.category}
                        </span>
                      </div>
                      <h3 className="mt-1 text-base font-bold text-white">
                        {event.name}
                      </h3>
                      <p className="text-xs text-slate-400">
                        {event.venue} · {formatDate(event.starts)}
                      </p>
                      <p className="mt-1.5 text-xs font-medium text-slate-300">
                        {formatCurrency(event.price)} ·{" "}
                        <span className="text-emerald-400">
                          {event.seats} seats available
                        </span>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setEditing(event)}
                        className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => removeEvent(event)}
                        className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-300 hover:bg-rose-500 hover:text-white"
                      >
                        Delete
                      </button>
                    </div>
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const form = e.currentTarget;
                      const extra = Number(new FormData(form).get("extra"));
                      addSeats(event, extra);
                      form.reset();
                    }}
                    className="mt-3 flex items-center gap-2 border-t border-slate-800/80 pt-3"
                  >
                    <input
                      name="extra"
                      type="number"
                      min="1"
                      required
                      placeholder="+ Seats"
                      className="w-28 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white focus:border-teal-500 focus:outline-none"
                    />
                    <button className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold text-teal-300 transition hover:bg-teal-500 hover:text-slate-950">
                      Add Seats
                    </button>
                  </form>
                </article>
              ))
            )}
          </div>
        </div>
      )}

      {activeTab === "bookings" && <AdminBookingsTable bookings={allBookings} />}
    </div>
  );
}
