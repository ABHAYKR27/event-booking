const express = require("express");
const requireAuth = require("../middlewares/requireAuth");
const { getMyBookings, cancelBooking } = require("../controllers/bookingController");

const router = express.Router();

router.get("/me", requireAuth, getMyBookings);
router.post("/:id/cancel", requireAuth, cancelBooking);

module.exports = router;
