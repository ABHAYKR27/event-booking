const express = require("express");
const requireAuth = require("../middlewares/requireAuth");
const requireAdmin = require("../middlewares/requireAdmin");
const { getDashboardStats, getAllBookings } = require("../controllers/adminController");

const router = express.Router();

router.get("/stats", requireAuth, requireAdmin, getDashboardStats);
router.get("/bookings", requireAuth, requireAdmin, getAllBookings);

module.exports = router;
