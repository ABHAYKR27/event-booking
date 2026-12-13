const mongoose = require("mongoose");

async function connectDB() {
    const uri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/event-booking";

    await mongoose.connect(uri);
    console.log("Connected to database:", mongoose.connection.name);
}

module.exports = connectDB;