import { formatCurrency, formatDate, hasStarted } from "../utils/formatters";

export default function BookingsPage({ bookings, onCancel }) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">My Bookings</h1>
        <p className="text-sm text-slate-400">
          View your ticket reservations or cancel before the event starts
        </p>
      </div>

      {bookings.length === 0 ? (
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 py-12 text-center text-slate-400">
          You have no bookings yet. Explore events to book your first ticket!
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {bookings.map((booking) => {
            const event = booking.eventId;
            const eventName = event?.name || "Event";
            const canCancel =
              event && !hasStarted(event) && booking.status === "confirmed";

            return (
              <article
                key={booking._id}
                className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900/80 p-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-lg font-bold text-white">{eventName}</h2>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        booking.status === "confirmed"
                          ? "bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30"
                          : "bg-rose-500/15 text-rose-300 ring-1 ring-rose-500/30"
                      }`}
                    >
                      {booking.status}
                    </span>
                  </div>
                  {event?.venue && (
                    <p className="mt-1 text-sm text-slate-400">{event.venue}</p>
                  )}
                  <p className="mt-3 text-sm font-medium text-slate-200">
                    {booking.tickets} {booking.tickets === 1 ? "ticket" : "tickets"} ·{" "}
                    <span className="text-teal-300">
                      {formatCurrency(booking.totalPrice)}
                    </span>
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Booked on {formatDate(booking.bookedAt)}
                  </p>
                </div>

                {canCancel && (
                  <div className="mt-4 border-t border-slate-800 pt-3">
                    <button
                      onClick={() => onCancel(booking)}
                      className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3.5 py-1.5 text-xs font-semibold text-rose-300 transition hover:bg-rose-500 hover:text-white"
                    >
                      Cancel Booking
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
