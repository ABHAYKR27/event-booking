const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("./models/User");
const requireAuth = require("./requireAuth");
const Event = require("./Event");
const requireAdmin = require("./requireAdmin");
const mongoose = require("mongoose");
const Booking = require("./Booking");
const buildEventFilter = require("./eventSearch");

const app = express();
app.use(express.json());

app.post("/api/auth/register", async (req, res) => {
  try {
    const { email, password } = req.body || {};

    if (typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return res.status(400).json({ message: "Enter a valid email." });
    }

    if (typeof password !== "string" || password.length < 8) {
      return res.status(400).json({ message: "Use at least 8 characters for the password." });
    }

    if (Buffer.byteLength(password, "utf8") > 72) {
      return res.status(400).json({ message: "Password exceeds the 72-byte limit." });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({ message: "An account with this email already exists." });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      email: normalizedEmail,
      passwordHash,
      role: "customer",
    });

    return res.status(201).json({
      id: user._id,
      email: user.email,
      role: user.role,
    });
  } catch (error) {
    if (error && error.code === 11000) {
      return res.status(409).json({ message: "An account with this email already exists." });
    }
    return res.status(500).json({ message: "Unable to register user." });
  }
});

app.post("/api/auth/login", async (req, res) => {
  const { email, password } = req.body || {};

  if (typeof email !== "string" || typeof password !== "string") {
    return res.status(400).json({ message: "Email and password are required." });
  }

  if (Buffer.byteLength(password, "utf8") > 72) {
    return res.status(401).json({ message: "Invalid email or password." });
  }

  try {
    const user = await User.findOne({
      email: email.trim().toLowerCase(),
    });

    if (!user) {
      return res.status(401).json({ message: "Invalid email or password." });
    }

    const passwordMatches = await bcrypt.compare(password, user.passwordHash);

    if (!passwordMatches) {
      return res.status(401).json({ message: "Invalid email or password." });
    }

    const token = jwt.sign(
      { sub: user.id, role: user.role },
      process.env.JWT_SECRET,
      { algorithm: "HS256", expiresIn: "1h" }
    );

    return res.status(200).json({ token });
  } catch (error) {
    return res.status(500).json({ message: "Could not complete login." });
  }
});

app.get("/api/events", requireAuth, async (req, res) => {
  try {
    const events = await Event.find({ starts: { $gt: new Date() } }).sort({ starts: 1 });
    return res.status(200).json(events);
  } catch (error) {
    return res.status(500).json({ message: "Unable to fetch events." });
  }
});

app.post("/api/events", requireAuth, async (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Admin access required." });
  }

  try {
    const { code, name, venue, category, price, seats, starts } = req.body || {};

    if (
      typeof code !== "string" || !code.trim() ||
      typeof name !== "string" || !name.trim() ||
      typeof venue !== "string" || !venue.trim() ||
      typeof category !== "string" || !category.trim()
    ) {
      return res.status(400).json({ message: "Code, name, venue, and category are required." });
    }

    if (typeof price !== "number" || Number.isNaN(price) || price < 0) {
      return res.status(400).json({ message: "Price must be a non-negative number." });
    }

    if (!Number.isInteger(seats) || seats < 1) {
      return res.status(400).json({ message: "Seats must be a positive integer." });
    }

    const startDate = new Date(starts);
    if (!starts || Number.isNaN(startDate.getTime())) {
      return res.status(400).json({ message: "Valid start date is required." });
    }

    const event = await Event.create({
      code: code.trim(),
      name: name.trim(),
      venue: venue.trim(),
      category: category.trim(),
      price,
      seats,
      starts: startDate,
    });

    return res.status(201).json(event);
  } catch (error) {
    if (error && error.code === 11000) {
      return res.status(409).json({ message: "An event with this code already exists." });
    }
    if (error && error.name === "ValidationError") {
      return res.status(400).json({ message: error.message });
    }
    return res.status(500).json({ message: "Unable to create event." });
  }
});


app.post("/api/events/:id/add-seats", requireAuth, requireAdmin, async (req, res) => {
    const eventId = req.params.id;
    const { seats } = req.body || {};

    if (!mongoose.isObjectIdOrHexString(eventId)) {
        return res.status(400).json({ message: "Invalid event ID." });
    }

    if (!Number.isSafeInteger(seats) || seats < 1) {
        return res.status(400).json({
            message: "Enter a whole number of at least 1."
        });
    }

    try {
        const event = await Event.findByIdAndUpdate(
            eventId,
            { $inc: { seats: seats } },
            { returnDocument: "after" }
        );

        if (!event) {
            return res.status(404).json({ message: "Event not found." });
        }

        return res.status(200).json(event);
    } catch {
        return res.status(500).json({ message: "Could not add seats." });
    }
});


app.post("/api/events/:id/book", requireAuth, async (req, res) => {
    const eventId = req.params.id;
    const { tickets } = req.body || {};

    if (!mongoose.isObjectIdOrHexString(eventId)) {
        return res.status(400).json({ message: "Invalid event ID." });
    }

    if (!Number.isSafeInteger(tickets) || tickets < 1) {
        return res.status(400).json({
            message: "Tickets must be a whole number of at least 1."
        });
    }

    try {
        await Booking.init();

        const booking = await mongoose.connection.transaction(async (session) => {
            const event = await Event.findOneAndUpdate(
                {
                    _id: eventId,
                    starts: { $gt: new Date() },
                    seats: { $gte: tickets }
                },
                { $inc: { seats: -tickets } },
                { session, returnDocument: "after" }
            );

            if (!event) {
                return null;
            }

            // Calculate from the saved event price, in paise first.
            const priceInPaise = Math.round(event.price * 100);

            const newBooking = new Booking({
                userId: req.user.id,
                eventId: event._id,
                tickets,
                totalPrice: (priceInPaise * tickets) / 100
            });

            await newBooking.save({ session });
            return newBooking;
        });

        if (!booking) {
            return res.status(409).json({
                message: "Event unavailable, already started, or too few seats left."
            });
        }

        return res.status(201).json(booking);
    } catch (error) {
        console.error("Booking failed:", error.message);
        return res.status(500).json({ message: "Could not complete booking." });
    }
});


app.get("/api/bookings/me", requireAuth, async (req, res) => {
    try {
        const bookings = await Booking.find({ userId: req.user.id })
            .populate("eventId", "name venue starts")
            .sort({ bookedAt: -1 });

        return res.status(200).json(bookings);
    } catch (error) {
        console.error("Could not load bookings:", error.message);
        return res.status(500).json({ message: "Could not load your bookings." });
    }
});


app.post("/api/bookings/:id/cancel", requireAuth, async (req, res) => {
    const bookingId = req.params.id;

    if (!mongoose.isObjectIdOrHexString(bookingId)) {
        return res.status(400).json({ message: "Invalid booking ID." });
    }

    try {
        const result = await mongoose.connection.transaction(async (session) => {
            const booking = await Booking.findOne({
                _id: bookingId,
                userId: req.user.id
            }).session(session);

            if (!booking) {
                return { status: 404, body: { message: "Booking not found." } };
            }

            if (booking.status === "cancelled") {
                return { status: 409, body: { message: "Booking already cancelled." } };
            }

            const update = await Event.updateOne(
                {
                    _id: booking.eventId,
                    starts: { $gt: new Date() }
                },
                { $inc: { seats: booking.tickets } },
                { session }
            );

            if (update.matchedCount === 0) {
                return {
                    status: 409,
                    body: { message: "This event is no longer available for cancellation." }
                };
            }

            booking.status = "cancelled";
            await booking.save({ session });

            return { status: 200, body: booking };
        });

        return res.status(result.status).json(result.body);
    } catch (error) {
        console.error("Cancellation failed:", error.message);
        return res.status(500).json({ message: "Could not cancel the booking." });
    }
});

app.get("/api/events/search", requireAuth, async (req, res) => {
    let filter;

    try {
        filter = buildEventFilter(req.query);
    } catch (error) {
        return res.status(400).json({ message: error.message });
    }

    try {
        const events = await Event.find(filter).sort({ starts: 1 });
        return res.status(200).json(events);
    } catch (error) {
        console.error("Event search failed:", error.message);
        return res.status(500).json({ message: "Could not search events." });
    }
});

app.put("/api/events/:id", requireAuth, requireAdmin, async (req, res) => {
    const eventId = req.params.id;
    const { code, name, venue, category, starts, price } = req.body || {};

    if (!mongoose.isObjectIdOrHexString(eventId)) {
        return res.status(400).json({ message: "Invalid event ID." });
    }

    const textFields = [code, name, venue, category];

    if (textFields.some(value => typeof value !== "string" || !value.trim())) {
        return res.status(400).json({
            message: "Enter the event code, name, venue and category."
        });
    }

    if (typeof starts !== "string" || Number.isNaN(Date.parse(starts))) {
        return res.status(400).json({ message: "Enter a valid start date and time." });
    }

    if (!Number.isFinite(price) || price < 0) {
        return res.status(400).json({ message: "Price must be zero or more." });
    }

    try {
        const event = await Event.findByIdAndUpdate(
            eventId,
            { $set: { code, name, venue, category, starts, price } },
            { returnDocument: "after", runValidators: true }
        );

        if (!event) {
            return res.status(404).json({ message: "Event not found." });
        }

        return res.status(200).json(event);
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ message: "This event code already exists." });
        }

        if (error.name === "ValidationError") {
            return res.status(400).json({ message: error.message });
        }

        return res.status(500).json({ message: "Could not update the event." });
    }
});

app.delete("/api/events/:id", requireAuth, requireAdmin, async (req, res) => {
    const eventId = req.params.id;

    if (!mongoose.isObjectIdOrHexString(eventId)) {
        return res.status(400).json({ message: "Invalid event ID." });
    }

    try {
        const result = await mongoose.connection.transaction(async (session) => {
            const confirmedBooking = await Booking.exists({
                eventId: eventId,
                status: "confirmed"
            }).session(session);

            if (confirmedBooking) {
                return "has-bookings";
            }

            const event = await Event.findByIdAndDelete(eventId, { session });

            if (!event) {
                return "missing";
            }

            return "deleted";
        });

        if (result === "has-bookings") {
            return res.status(409).json({
                message: "This event still has confirmed bookings."
            });
        }

        if (result === "missing") {
            return res.status(404).json({ message: "Event not found." });
        }

        return res.status(204).end();
    } catch (error) {
        console.error("Event deletion failed:", error.message);
        return res.status(500).json({ message: "Could not delete the event." });
    }
});

module.exports = app;