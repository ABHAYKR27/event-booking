const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const Event = require("./models/Event");
const User = require("./models/User");
const requireAuth = require("./requireAuth");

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

module.exports = app;