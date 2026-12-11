import { useState } from 'react'
import Auth from './Auth'
import Events from './Events'
import Bookings from './Bookings'
import Admin from './Admin'
import { firstEvent, demoUsers, canBook, changeSeats, hasStarted } from './model.mjs'
import './booking.css'

export default function App() {
  const [page, setPage] = useState('Events')
  const [users, setUsers] = useState(demoUsers)
  const [user, setUser] = useState(null)
  const [events, setEvents] = useState([firstEvent])
  const [bookings, setBookings] = useState([])
  const [message, setMessage] = useState('')

  function openPage(name) {
    setPage(name)
    setMessage('')
  }

  function bookTickets(event, tickets) {
    if (!canBook(event, tickets)) {
      setMessage('Choose a valid quantity for an upcoming event.')
      return
    }

    const newBooking = {
      id: crypto.randomUUID(),
      eventId: event.id,
      eventName: event.name,
      email: user.email,
      tickets: tickets,
      total: Math.round(event.price * 100) * tickets / 100,
      bookedAt: new Date().toISOString(),
      status: 'Confirmed'
    }

    setBookings([...bookings, newBooking])
    setEvents(changeSeats(events, event.id, -tickets))
    setMessage('Booking confirmed. Open My Bookings to see it.')
  }

  function cancelBooking(booking) {
    const event = events.find(item => item.id === booking.eventId)
    if (!event || hasStarted(event)) return
    if (booking.email !== user.email || booking.status !== 'Confirmed') return

    const updated = bookings.map(item => {
      if (item.id === booking.id) return { ...item, status: 'Cancelled' }
      return item
    })

    setBookings(updated)
    setEvents(changeSeats(events, event.id, booking.tickets))
    setMessage('Booking cancelled. Seats returned.')
  }

  if (!user) {
    return <Auth users={users} onLogin={setUser}
      onRegister={account => setUsers([...users, account])} />
  }

  return <main>
    <header>
      <strong>Event Booking</strong>
      <nav>
        <button onClick={() => openPage('Events')}>Events</button>
        <button onClick={() => openPage('Bookings')}>My Bookings</button>
        {user.role === 'admin' && <button onClick={() => openPage('Admin')}>Manage Events</button>}
        <button onClick={() => { setUser(null); openPage('Events') }}>Log out</button>
      </nav>
    </header>
    {message && <p role="status">{message}</p>}
    {page === 'Events' && <Events events={events} onBook={bookTickets} />}
    {page === 'Bookings' && <Bookings events={events}
      bookings={bookings.filter(item => item.email === user.email)} onCancel={cancelBooking} />}
    {page === 'Admin' && user.role === 'admin' && <Admin events={events}
      setEvents={setEvents} bookings={bookings} />}
  </main>
}
