const express = require("express");
const bcrypt = require("bcryptjs");
const User = require("./models/User"); // agar file backend/User.js hai toh "./User" kar dein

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

module.exports = app;