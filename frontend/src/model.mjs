// Sample data for the frontend demo. The backend will supply this later.
const start = new Date()
start.setDate(start.getDate() + 10)
start.setHours(18, 0, 0, 0)

export const firstEvent = {
  id: 1,
  code: 'CMN01',
  name: 'College Music Night',
  venue: 'Kolkata',
  category: 'Concert',
  starts: start.toISOString(),
  price: 500,
  seats: 10
}

export const demoUsers = [
  { email: 'customer@example.test', password: 'demo123', role: 'customer' },
  { email: 'admin@example.test', password: 'demo123', role: 'admin' }
]

export function hasStarted(event) {
  return new Date(event.starts) <= new Date()
}

export function formatDate(value) {
  return new Date(value).toLocaleString('en-IN')
}

export function canBook(event, tickets) {
  if (hasStarted(event)) return false
  if (!Number.isInteger(tickets)) return false
  return tickets >= 1 && tickets <= event.seats
}

// Make a new array so React can display the updated seat count.
export function changeSeats(events, eventId, amount) {
  return events.map(event => {
    if (event.id === eventId) {
      return { ...event, seats: event.seats + amount }
    }
    return event
  })
}
