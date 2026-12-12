import { useState, useEffect } from "react";
import { formatDate, hasStarted } from "./model.mjs";
import { apiRequest } from "./api";

function EventCard({ event, onBook }) {
  const [tickets, setTickets] = useState("1");

  function submit(e) {
    e.preventDefault();
    onBook(event, Number(tickets));
  }

  return (
    <article>
      <h2>{event.name}</h2>
      <p>
        {event.category} · {event.venue} · {formatDate(event.starts)}
      </p>
      <p>
        ₹{event.price} per ticket · {event.seats} seats available
      </p>
      <form onSubmit={submit}>
        <label>
          Tickets
          <input
            type="number"
            min="1"
            max={event.seats}
            required
            value={tickets}
            onChange={(e) => setTickets(e.target.value)}
          />
        </label>
        <button disabled={event.seats === 0 || hasStarted(event)}>
          Book tickets
        </button>
      </form>
    </article>
  );
}

export default function Events({ events, token, onBook }) {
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
    <>
      <h1>Upcoming events</h1>
      <form
        onSubmit={search}
        onReset={() => {
          setError("");
          setVisible(events);
        }}
        className="filters"
      >
        <label>Event name<input name="name" /></label>
        <label>Venue<input name="venue" /></label>
        <label>Category<input name="category" /></label>
        <label>From date<input name="from" type="date" /></label>
        <label>To date<input name="to" type="date" /></label>
        <label>Minimum price<input name="min" type="number" min="0" step="0.01" /></label>
        <label>Maximum price<input name="max" type="number" min="0" step="0.01" /></label>
        <button>Search</button>
        <button type="reset">Clear</button>
      </form>
      {error && <p role="alert">{error}</p>}
      {visible.map((event) => (
        <EventCard key={event._id} event={event} onBook={onBook} />
      ))}
      {visible.length === 0 && <p>No matching events.</p>}
    </>
  );
}
