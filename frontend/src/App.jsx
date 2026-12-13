import { useState, useEffect, useCallback } from "react";
import Navbar from "./components/Navbar";
import AuthPage from "./pages/AuthPage";
import EventsPage from "./pages/EventsPage";
import BookingsPage from "./pages/BookingsPage";
import AdminDashboard from "./pages/AdminDashboard";
import { apiRequest } from "./services/api";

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
    setPage(account.role === "admin" ? "Admin" : "Events");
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
      setMessage("Booking confirmed! Open My Bookings to view details.");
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
      setMessage("Booking cancelled and seats returned.");
    } catch (err) {
      setMessage(err.message);
    }
  }

  if (!user) {
    return <AuthPage onLogin={handleLogin} />;
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Navbar
        user={user}
        activePage={page}
        onNavigate={openPage}
        onLogout={handleLogout}
      />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        {message && (
          <div
            role="status"
            className="mb-6 flex items-center justify-between rounded-xl border border-teal-500/30 bg-teal-500/10 px-4 py-3 text-sm text-teal-200"
          >
            <span>{message}</span>
            <button
              onClick={() => setMessage("")}
              className="text-xs font-semibold text-teal-300 hover:text-white"
            >
              Dismiss
            </button>
          </div>
        )}

        {page === "Events" && (
          <EventsPage events={events} token={user.token} onBook={bookTickets} />
        )}
        {page === "Bookings" && (
          <BookingsPage bookings={bookings} onCancel={cancelBooking} />
        )}
        {page === "Admin" && user.role === "admin" && (
          <AdminDashboard
            events={events}
            token={user.token}
            onRefresh={refreshData}
          />
        )}
      </main>
    </div>
  );
}
