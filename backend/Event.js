const mongoose = require("mongoose");

const eventSchema = new mongoose.Schema({
    code: {
        type: String,
        required: true,
        unique: true,
        uppercase: true,
        trim: true
    },
    name: { type: String, required: true, trim: true },
    venue: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true },
    starts: { type: Date, required: true },
    price: { type: Number, required: true, min: 0 },
    seats: {
        type: Number,
        required: true,
        min: 0,
        validate: {
            validator: Number.isSafeInteger,
            message: "Seats must be a whole number."
        }
    }
});

module.exports = mongoose.model("Event", eventSchema);