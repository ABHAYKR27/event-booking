import { useState, useEffect, useCallback } from "react";
import Auth from "./Auth";
import Events from "./Events";
import Bookings from "./Bookings";
import Admin from "./Admin";
import { apiRequest } from "./api";
import "./booking.css";

const STORAGE_KEY = "event_booking_session";

export default function App() {
  const [page, setPage] = useState("Events");
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [events, setEvents] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [message, setMessage] = useState("");

  function handleLogin(account) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(account));
    setUser(account);
    setPage("Events");
    setMessage("");
  }

  function handleLogout() {
    localStorage.removeItem(STORAGE_KEY);
    setUser(null);
    setEvents([]);
    setBookings([]);
    setPage("Events");
    setMessage("");
  }

  const refreshData = useCallback(async () => {
    if (!user?.token) return;
    try {
      const [eventsData, bookingsData] = await Promise.all([
        apiRequest("/api/events", { token: user.token }),
        apiRequest("/api/bookings/me", { token: user.token }),
      ]);
      setEvents(eventsData);
      setBookings(bookingsData);
    } catch (err) {
      if (err.message.toLowerCase().includes("token") || err.message.includes("401")) {
        handleLogout();
      } else {
        setMessage(err.message);
      }
    }
  }, [user?.token]);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  function openPage(name) {
    setPage(name);
    setMessage("");
  }

  async function bookTickets(event, tickets) {
    try {
      await apiRequest(`/api/events/${event._id}/book`, {
        method: "POST",
        token: user.token,
        body: { tickets },
      });
      await refreshData();
      setMessage("Booking confirmed. Open My Bookings to see it.");
    } catch (err) {
      setMessage(err.message);
    }
  }

  async function cancelBooking(booking) {
    try {
      await apiRequest(`/api/bookings/${booking._id}/cancel`, {
        method: "POST",
        token: user.token,
      });
      await refreshData();
      setMessage("Booking cancelled. Seats returned.");
    } catch (err) {
      setMessage(err.message);
    }
  }

  if (!user) {
    return <Auth onLogin={handleLogin} />;
  }

  return (
    <main>
      <header>
        <strong>
          Event Booking ({user.email} · {user.role})
        </strong>
        <nav>
          <button onClick={() => openPage("Events")}>Events</button>
          <button onClick={() => openPage("Bookings")}>My Bookings</button>
          {user.role === "admin" && (
            <button onClick={() => openPage("Admin")}>Manage Events</button>
          )}
          <button onClick={handleLogout}>Log out</button>
        </nav>
      </header>
      {message && <p role="status">{message}</p>}
      {page === "Events" && (
        <Events events={events} token={user.token} onBook={bookTickets} />
      )}
      {page === "Bookings" && (
        <Bookings bookings={bookings} onCancel={cancelBooking} />
      )}
      {page === "Admin" && user.role === "admin" && (
        <Admin
          events={events}
          token={user.token}
          onRefresh={refreshData}
        />
      )}
    </main>
  );
}
