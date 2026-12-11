const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { randomBytes, randomUUID } = require("node:crypto");
const mongoose = require("mongoose");
const request = require("supertest");
const jwt = require("jsonwebtoken");
const app = require("./app");

const futureCode = `FUTURE-${randomUUID()}`;
const pastCode = `PAST-${randomUUID()}`;
let token;

before(async () => {
    process.env.JWT_SECRET = randomBytes(32).toString("hex");

    await mongoose.connect("mongodb://127.0.0.1:27017/event_booking_test");

    // Login is tested separately. Here we create a signed token
    // so these tests can focus on the events route.
    token = jwt.sign(
        { sub: new mongoose.Types.ObjectId().toString(), role: "customer" },
        process.env.JWT_SECRET,
        { algorithm: "HS256", expiresIn: "1h" }
    );

    const oneDay = 24 * 60 * 60 * 1000;
    const eventDetails = {
        venue: "Kolkata",
        category: "Concert",
        price: 500,
        seats: 10
    };

    await mongoose.connection.collection("events").insertMany([
        {
            ...eventDetails,
            code: futureCode,
            name: "Tomorrow's concert",
            starts: new Date(Date.now() + oneDay)
        },
        {
            ...eventDetails,
            code: pastCode,
            name: "Yesterday's concert",
            starts: new Date(Date.now() - oneDay)
        }
    ]);
});

after(async () => {
    await mongoose.connection.collection("events").deleteMany({
        code: { $in: [futureCode, pastCode] }
    });
    await mongoose.disconnect();
});

test("viewing events without a token returns 401", async () => {
    const response = await request(app).get("/api/events");
    assert.equal(response.status, 401);
});

test("viewing events with an invalid token returns 401", async () => {
    const response = await request(app)
        .get("/api/events")
        .set("Authorization", "Bearer invalid-token");

    assert.equal(response.status, 401);
});

test("a logged-in customer sees upcoming events and past events are excluded", async () => {
    const response = await request(app)
        .get("/api/events")
        .set("Authorization", `Bearer ${token}`);

    assert.equal(response.status, 200);

    const codes = response.body.map(event => event.code);
    assert.ok(codes.includes(futureCode));
    assert.ok(!codes.includes(pastCode));
});