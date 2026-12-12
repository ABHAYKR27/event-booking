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


function makeEvent() {
    return {
        code: `MUSIC-${randomUUID()}`.toUpperCase(),
        name: "College Music Night",
        venue: "Kolkata",
        category: "Concert",
        starts: new Date(Date.now() + 86400000).toISOString(),
        price: 500,
        seats: 10
    };
}

function makeAdminToken() {
    return jwt.sign(
        { sub: new mongoose.Types.ObjectId().toString(), role: "admin" },
        process.env.JWT_SECRET,
        { algorithm: "HS256", expiresIn: "1h" }
    );
}

function createEvent(event, userToken) {
    return request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${userToken}`)
        .send(event);
}

test("a customer cannot create an event", async () => {
    const event = makeEvent();
    const response = await createEvent(event, token);

    assert.equal(response.status, 403);

    const saved = await mongoose.connection.collection("events")
        .findOne({ code: event.code });
    assert.equal(saved, null);
});

test("an admin can create an event and a customer can see it", async (t) => {
    const event = makeEvent();
    t.after(() => mongoose.connection.collection("events")
        .deleteMany({ code: event.code }));

    const response = await createEvent(event, makeAdminToken());
    assert.equal(response.status, 201);
    assert.ok(response.body._id);

    const list = await request(app)
        .get("/api/events")
        .set("Authorization", `Bearer ${token}`);

    assert.equal(list.status, 200);
    const saved = list.body.find(item => item.code === event.code);
    assert.ok(saved);
    assert.equal(saved.price, 500);
    assert.equal(saved.seats, 10);
});

test("an admin cannot create two events with the same code", async (t) => {
    const event = makeEvent();
    const adminToken = makeAdminToken();

    t.after(() => mongoose.connection.collection("events")
        .deleteMany({ code: event.code }));

    const first = await createEvent(event, adminToken);
    const second = await createEvent(event, adminToken);

    assert.equal(first.status, 201);
    assert.equal(second.status, 409);
});

test("an admin cannot create an event with a negative price", async () => {
    const event = makeEvent();
    event.price = -50;

    const response = await createEvent(event, makeAdminToken());
    assert.equal(response.status, 400);
});