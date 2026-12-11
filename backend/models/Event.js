const mongoose = require("mongoose");

const eventSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    venue: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0 },
    seats: { type: Number, required: true, min: 0 },
    starts: { type: Date, required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Event", eventSchema);