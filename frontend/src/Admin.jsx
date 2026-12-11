import { useState } from 'react'
import { changeSeats } from './model.mjs'

function localDate(value) {
  if (!value) return ''
  const date = new Date(value)
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000)
  return local.toISOString().slice(0, 16)
}

export default function Admin({ events, setEvents, bookings }) {
  const [editing, setEditing] = useState(null)
  const [message, setMessage] = useState('')

  function save(e) {
    e.preventDefault()
    const form = e.currentTarget
    const fields = new FormData(form)
    const code = fields.get('code').trim().toUpperCase()
    const duplicate = events.some(item => item.code === code && item.id !== editing?.id)
    if (duplicate) {
      setMessage('Choose a unique event code.')
      return
    }
    const event = {
      id: editing?.id ?? crypto.randomUUID(),
      code: code,
      name: fields.get('name').trim(),
      venue: fields.get('venue').trim(),
      category: fields.get('category').trim(),
      starts: new Date(fields.get('starts')).toISOString(),
      price: Number(fields.get('price')),
      seats: Number(fields.get('seats'))
    }
    if (editing) {
      setEvents(events.map(item => item.id === event.id ? event : item))
    } else {
      setEvents([...events, event])
    }
    form.reset()
    setEditing(null)
    setMessage('Event saved.')
  }

  function remove(event) {
    if (bookings.some(b => b.eventId === event.id && b.status === 'Confirmed')) {
      setMessage('This event still has confirmed bookings.')
      return
    }
    if (!window.confirm('Delete ' + event.name + '?')) return
    setEvents(events.filter(item => item.id !== event.id))
    if (editing?.id === event.id) setEditing(null)
    setMessage('Event deleted.')
  }

  function addSeats(e, event) {
    e.preventDefault()
    const fields = new FormData(e.currentTarget)
    const extra = Number(fields.get('extra'))
    setEvents(changeSeats(events, event.id, extra))
    e.currentTarget.reset()
    setMessage('Seats added.')
  }

  return <>
    <h1>Manage events</h1>
    {message && <p role="status">{message}</p>}
    <form key={editing?.id ?? 'new'} onSubmit={save} className="filters">
      <h2>{editing ? 'Edit event' : 'New event'}</h2>
      <label>Event code<input name="code" required defaultValue={editing?.code} /></label>
      <label>Name<input name="name" required defaultValue={editing?.name} /></label>
      <label>Venue<input name="venue" required defaultValue={editing?.venue} /></label>
      <label>Category<input name="category" required defaultValue={editing?.category} /></label>
      <label>Starts<input name="starts" type="datetime-local" required defaultValue={localDate(editing?.starts)} /></label>
      <label>Price<input name="price" type="number" min="0" step="0.01" required defaultValue={editing?.price} /></label>
      <label>Available seats<input name="seats" type="number" min="0" required defaultValue={editing?.seats} /></label>
      <button>Save event</button>
      {editing && <button type="button" onClick={() => setEditing(null)}>Stop editing</button>}
    </form>
    {events.map(event => <article key={event.id}>
      <h2>{event.name}</h2><p>{event.code} · {event.seats} seats available</p>
      <button onClick={() => setEditing(event)}>Edit</button>
      <button onClick={() => remove(event)}>Delete</button>
      <form onSubmit={e => addSeats(e, event)}>
        <label>Additional seats<input name="extra" type="number" min="1" required /></label>
        <button>Add seats</button>
      </form>
    </article>)}
  </>
}
