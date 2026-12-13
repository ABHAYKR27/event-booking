const mongoose = require("mongoose");
const Event = require("../models/Event");
const Booking = require("../models/Booking");

async function bookEvent(req, res) {
  const eventId = req.params.id;
  const { tickets } = req.body || {};

  if (!mongoose.isObjectIdOrHexString(eventId)) {
    return res.status(400).json({ message: "Invalid event ID." });
  }

  if (!Number.isSafeInteger(tickets) || tickets < 1) {
    return res.status(400).json({
      message: "Tickets must be a whole number of at least 1.",
    });
  }

  try {
    await Booking.init();

    const booking = await mongoose.connection.transaction(async (session) => {
      const event = await Event.findOneAndUpdate(
        {
          _id: eventId,
          starts: { $gt: new Date() },
          seats: { $gte: tickets },
        },
        { $inc: { seats: -tickets } },
        { session, returnDocument: "after" }
      );

      if (!event) {
        return null;
      }

      const priceInPaise = Math.round(event.price * 100);

      const newBooking = new Booking({
        userId: req.user.id,
        eventId: event._id,
        tickets,
        totalPrice: (priceInPaise * tickets) / 100,
      });

      await newBooking.save({ session });
      return newBooking;
    });

    if (!booking) {
      return res.status(409).json({
        message: "Event unavailable, already started, or too few seats left.",
      });
    }

    return res.status(201).json(booking);
  } catch (error) {
    console.error("Booking failed:", error.message);
    return res.status(500).json({ message: "Could not complete booking." });
  }
}

async function getMyBookings(req, res) {
  try {
    const bookings = await Booking.find({ userId: req.user.id })
      .populate("eventId", "name venue starts")
      .sort({ bookedAt: -1 });

    return res.status(200).json(bookings);
  } catch (error) {
    console.error("Could not load bookings:", error.message);
    return res.status(500).json({ message: "Could not load your bookings." });
  }
}

async function cancelBooking(req, res) {
  const bookingId = req.params.id;

  if (!mongoose.isObjectIdOrHexString(bookingId)) {
    return res.status(400).json({ message: "Invalid booking ID." });
  }

  try {
    const result = await mongoose.connection.transaction(async (session) => {
      const booking = await Booking.findOne({
        _id: bookingId,
        userId: req.user.id,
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
          starts: { $gt: new Date() },
        },
        { $inc: { seats: booking.tickets } },
        { session }
      );

      if (update.matchedCount === 0) {
        return {
          status: 409,
          body: { message: "This event is no longer available for cancellation." },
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
}

module.exports = { bookEvent, getMyBookings, cancelBooking };
