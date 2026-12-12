const mongoose = require("mongoose");

const bookingSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true
    },
    eventId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Event",
        required: true
    },
    tickets: { type: Number, required: true, min: 1 },
    totalPrice: { type: Number, required: true, min: 0 },
    bookedAt: { type: Date, default: Date.now },
    status: {
        type: String,
        enum: ["confirmed", "cancelled"],
        default: "confirmed"
    }
});

module.exports = mongoose.model("Booking", bookingSchema);