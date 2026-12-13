const mongoose = require("mongoose");
const Event = require("../models/Event");
const Booking = require("../models/Booking");
const buildEventFilter = require("../utils/eventSearch");

async function listEvents(req, res) {
  try {
    const events = await Event.find({ starts: { $gt: new Date() } }).sort({ starts: 1 });
    return res.status(200).json(events);
  } catch {
    return res.status(500).json({ message: "Unable to fetch events." });
  }
}

async function searchEvents(req, res) {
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
}

async function createEvent(req, res) {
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
}

async function updateEvent(req, res) {
  const eventId = req.params.id;
  const { code, name, venue, category, starts, price } = req.body || {};

  if (!mongoose.isObjectIdOrHexString(eventId)) {
    return res.status(400).json({ message: "Invalid event ID." });
  }

  const textFields = [code, name, venue, category];
  if (textFields.some((value) => typeof value !== "string" || !value.trim())) {
    return res.status(400).json({
      message: "Enter the event code, name, venue and category.",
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
}

async function addSeats(req, res) {
  const eventId = req.params.id;
  const { seats } = req.body || {};

  if (!mongoose.isObjectIdOrHexString(eventId)) {
    return res.status(400).json({ message: "Invalid event ID." });
  }

  if (!Number.isSafeInteger(seats) || seats < 1) {
    return res.status(400).json({
      message: "Enter a whole number of at least 1.",
    });
  }

  try {
    const event = await Event.findByIdAndUpdate(
      eventId,
      { $inc: { seats } },
      { returnDocument: "after" }
    );

    if (!event) {
      return res.status(404).json({ message: "Event not found." });
    }

    return res.status(200).json(event);
  } catch {
    return res.status(500).json({ message: "Could not add seats." });
  }
}

async function deleteEvent(req, res) {
  const eventId = req.params.id;

  if (!mongoose.isObjectIdOrHexString(eventId)) {
    return res.status(400).json({ message: "Invalid event ID." });
  }

  try {
    const result = await mongoose.connection.transaction(async (session) => {
      const confirmedBooking = await Booking.exists({
        eventId,
        status: "confirmed",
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
        message: "This event still has confirmed bookings.",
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
}

module.exports = {
  listEvents,
  searchEvents,
  createEvent,
  updateEvent,
  addSeats,
  deleteEvent,
};
