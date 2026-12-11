import { useState } from 'react'
import { formatDate, hasStarted } from './model.mjs'

function EventCard({ event, onBook }) {
  const [tickets, setTickets] = useState('1')

  function submit(e) {
    e.preventDefault()
    onBook(event, Number(tickets))
  }

  return <article>
    <h2>{event.name}</h2>
    <p>{event.category} · {event.venue} · {formatDate(event.starts)}</p>
    <p>₹{event.price} per ticket · {event.seats} seats available</p>
    <form onSubmit={submit}>
      <label>Tickets<input type="number" min="1" max={event.seats} required
        value={tickets} onChange={e => setTickets(e.target.value)} /></label>
      <button disabled={event.seats === 0 || hasStarted(event)}>Book tickets</button>
    </form>
  </article>
}

export default function Events({ events, onBook }) {
  const [filters, setFilters] = useState({})

  function search(e) {
    e.preventDefault()
    // Read the inputs when the customer clicks Search.
    const values = new FormData(e.currentTarget)
    setFilters(Object.fromEntries(values))
  }

  function matches(event) {
    if (hasStarted(event)) return false
    for (const key of ['name', 'venue', 'category']) {
      const searchText = (filters[key] || '').trim().toLowerCase()
      if (!event[key].toLowerCase().includes(searchText)) return false
    }
    const start = new Date(event.starts)
    if (filters.from && start < new Date(filters.from + 'T00:00')) return false
    if (filters.to && start > new Date(filters.to + 'T23:59:59.999')) return false
    if (filters.min && event.price < Number(filters.min)) return false
    if (filters.max && event.price > Number(filters.max)) return false
    return true
  }

  const visible = events.filter(matches)
  return <>
    <h1>Upcoming events</h1>
    <form onSubmit={search} onReset={() => setFilters({})} className="filters">
      <label>Event name<input name="name" /></label>
      <label>Venue<input name="venue" /></label>
      <label>Category<input name="category" /></label>
      <label>From date<input name="from" type="date" /></label>
      <label>To date<input name="to" type="date" /></label>
      <label>Minimum price<input name="min" type="number" min="0" step="0.01" /></label>
      <label>Maximum price<input name="max" type="number" min="0" step="0.01" /></label>
      <button>Search</button><button type="reset">Clear</button>
    </form>
    {visible.map(event => <EventCard key={event.id} event={event} onBook={onBook} />)}
    {visible.length === 0 && <p>No matching events.</p>}
  </>
}
