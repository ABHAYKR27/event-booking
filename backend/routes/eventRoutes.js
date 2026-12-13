const express = require("express");
const requireAuth = require("../middlewares/requireAuth");
const requireAdmin = require("../middlewares/requireAdmin");
const {
  listEvents,
  searchEvents,
  createEvent,
  updateEvent,
  addSeats,
  deleteEvent,
} = require("../controllers/eventController");
const { bookEvent } = require("../controllers/bookingController");

const router = express.Router();

router.get("/", requireAuth, listEvents);
router.get("/search", requireAuth, searchEvents);
router.post("/", requireAuth, requireAdmin, createEvent);
router.put("/:id", requireAuth, requireAdmin, updateEvent);
router.post("/:id/add-seats", requireAuth, requireAdmin, addSeats);
router.post("/:id/book", requireAuth, bookEvent);
router.delete("/:id", requireAuth, requireAdmin, deleteEvent);

module.exports = router;
