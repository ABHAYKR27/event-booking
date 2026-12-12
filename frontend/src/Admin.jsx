import { useState } from "react";
import { apiRequest } from "./api";

function localDate(value) {
  if (!value) return "";
  const date = new Date(value);
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
}

export default function Admin({ events, token, onRefresh }) {
  const [editing, setEditing] = useState(null);
  const [message, setMessage] = useState("");

  async function save(e) {
    e.preventDefault();
    setMessage("");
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
      await onRefresh();
      form.reset();
      setEditing(null);
      setMessage("Event saved to MongoDB.");
    } catch (err) {
      setMessage(err.message);
    }
  }

  async function remove(event) {
    if (!window.confirm("Delete " + event.name + "?")) return;
    setMessage("");
    try {
      await apiRequest(`/api/events/${event._id}`, {
        method: "DELETE",
        token,
      });
      await onRefresh();
      if (editing?._id === event._id) setEditing(null);
      setMessage("Event deleted.");
    } catch (err) {
      setMessage(err.message);
    }
  }

  async function addSeats(e, event) {
    e.preventDefault();
    setMessage("");
    const form = e.currentTarget;
    const extra = Number(new FormData(form).get("extra"));
    try {
      await apiRequest(`/api/events/${event._id}/add-seats`, {
        method: "POST",
        token,
        body: { seats: extra },
      });
      await onRefresh();
      form.reset();
      setMessage("Seats added.");
    } catch (err) {
      setMessage(err.message);
    }
  }

  return (
    <>
      <h1>Manage events</h1>
      {message && <p role="status">{message}</p>}
      <form key={editing?._id ?? "new"} onSubmit={save} className="filters">
        <h2>{editing ? "Edit event" : "New event"}</h2>
        <label>Event code<input name="code" required defaultValue={editing?.code} /></label>
        <label>Name<input name="name" required defaultValue={editing?.name} /></label>
        <label>Venue<input name="venue" required defaultValue={editing?.venue} /></label>
        <label>Category<input name="category" required defaultValue={editing?.category} /></label>
        <label>Starts<input name="starts" type="datetime-local" required defaultValue={localDate(editing?.starts)} /></label>
        <label>Price<input name="price" type="number" min="0" step="0.01" required defaultValue={editing?.price} /></label>
        <label>
          Available seats
          <input
            name="seats"
            type="number"
            min="1"
            required
            disabled={Boolean(editing)}
            defaultValue={editing?.seats}
          />
        </label>
        <button>Save event</button>
        {editing && (
          <button type="button" onClick={() => setEditing(null)}>
            Stop editing
          </button>
        )}
      </form>
      {events.map((event) => (
        <article key={event._id}>
          <h2>{event.name}</h2>
          <p>
            {event.code} · {event.seats} seats available
          </p>
          <button onClick={() => setEditing(event)}>Edit</button>
          <button onClick={() => remove(event)}>Delete</button>
          <form onSubmit={(e) => addSeats(e, event)}>
            <label>
              Additional seats
              <input name="extra" type="number" min="1" required />
            </label>
            <button>Add seats</button>
          </form>
        </article>
      ))}
    </>
  );
}
