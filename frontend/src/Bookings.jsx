import { formatDate, hasStarted } from "./model.mjs";

export default function Bookings({ bookings, onCancel }) {
  return (
    <>
      <h1>My bookings</h1>
      {bookings.length === 0 && <p>You have no bookings yet.</p>}
      {bookings.map((booking) => {
        const event = booking.eventId;
        const eventName = event?.name || "Event";
        const canCancel =
          event && !hasStarted(event) && booking.status === "confirmed";

        return (
          <article key={booking._id}>
            <h2>{eventName}</h2>
            <p>
              {booking.tickets} tickets · ₹{booking.totalPrice} · {booking.status}
            </p>
            <p>Booked on {formatDate(booking.bookedAt)}</p>
            {canCancel && (
              <button onClick={() => onCancel(booking)}>Cancel booking</button>
            )}
          </article>
        );
      })}
    </>
  );
}
