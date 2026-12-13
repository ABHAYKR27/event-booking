const Event = require("../models/Event");
const Booking = require("../models/Booking");
const User = require("../models/User");

async function getDashboardStats(req, res) {
  try {
    const [events, bookingSummary, customerCount] = await Promise.all([
      Event.find().sort({ starts: 1 }),
      Booking.aggregate([
        {
          $group: {
            _id: "$status",
            count: { $sum: 1 },
            tickets: { $sum: "$tickets" },
            revenue: { $sum: "$totalPrice" },
          },
        },
      ]),
      User.countDocuments({ role: "customer" }),
    ]);

    const confirmed = bookingSummary.find((item) => item._id === "confirmed") || {
      count: 0,
      tickets: 0,
      revenue: 0,
    };
    const cancelled = bookingSummary.find((item) => item._id === "cancelled") || {
      count: 0,
      tickets: 0,
      revenue: 0,
    };

    const now = new Date();
    const upcomingEvents = events.filter((e) => new Date(e.starts) > now);
    const lowSeatEvents = upcomingEvents.filter((e) => e.seats <= 10);

    return res.status(200).json({
      totalEvents: events.length,
      upcomingEventsCount: upcomingEvents.length,
      totalCustomers: customerCount,
      confirmedBookings: confirmed.count,
      cancelledBookings: cancelled.count,
      ticketsSold: confirmed.tickets,
      totalRevenue: Number(confirmed.revenue.toFixed(2)),
      lowSeatEvents,
    });
  } catch (error) {
    console.error("Admin stats failed:", error.message);
    return res.status(500).json({ message: "Could not load admin dashboard stats." });
  }
}

async function getAllBookings(req, res) {
  try {
    const bookings = await Booking.find()
      .populate("userId", "email name")
      .populate("eventId", "code name venue starts price")
      .sort({ bookedAt: -1 });

    return res.status(200).json(bookings);
  } catch (error) {
    console.error("Admin bookings fetch failed:", error.message);
    return res.status(500).json({ message: "Could not load all bookings." });
  }
}

module.exports = { getDashboardStats, getAllBookings };
