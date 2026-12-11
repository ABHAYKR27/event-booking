import { formatDate, hasStarted } from './model.mjs'

export default function Bookings({ bookings, events, onCancel }) {
  return <>
    <h1>My bookings</h1>
    {bookings.length === 0 && <p>You have no bookings yet.</p>}
    {bookings.map(booking => {
      const event = events.find(item => item.id === booking.eventId)
      const canCancel = event && !hasStarted(event) && booking.status === 'Confirmed'
      return <article key={booking.id}>
        <h2>{booking.eventName}</h2>
        <p>{booking.tickets} tickets · ₹{booking.total} · {booking.status}</p>
        <p>Booked on {formatDate(booking.bookedAt)}</p>
        {canCancel && <button onClick={() => onCancel(booking)}>Cancel booking</button>}
      </article>
    })}
  </>
}
