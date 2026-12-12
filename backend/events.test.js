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

    await mongoose.connect("mongodb://localhost:27018/event_booking_test?replicaSet=bookingRS");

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


// Create an event for one test, then remove it when that test finishes.
async function createTestEvent(t) {
    const event = makeEvent();
    const events = mongoose.connection.collection("events");

    t.after(() => events.deleteMany({ code: event.code }));

    const response = await createEvent(event, makeAdminToken());
    assert.equal(response.status, 201);

    return response.body;
}

function addSeats(eventId, seats, userToken) {
    return request(app)
        .post(`/api/events/${eventId}/add-seats`)
        .set("Authorization", `Bearer ${userToken}`)
        .send({ seats });
}

test("an admin can add 5 seats to an event with 10 seats", async (t) => {
    const event = await createTestEvent(t);

    const response = await addSeats(event._id, 5, makeAdminToken());

    assert.equal(response.status, 200);
    assert.equal(response.body.seats, 15);

    const saved = await mongoose.connection.collection("events")
        .findOne({ code: event.code });

    assert.equal(saved.seats, 15);
});

test("a customer cannot add seats", async (t) => {
    const event = await createTestEvent(t);

    // 'token' is the customer token from your existing before() block.
    const response = await addSeats(event._id, 5, token);

    assert.equal(response.status, 403);

    const saved = await mongoose.connection.collection("events")
        .findOne({ code: event.code });

    assert.equal(saved.seats, 10);
});

test("invalid seat quantities leave the seat count unchanged", async (t) => {
    const event = await createTestEvent(t);
    const adminToken = makeAdminToken();

    for (const quantity of [0, -2, 1.5, "5"]) {
        const response = await addSeats(event._id, quantity, adminToken);
        assert.equal(response.status, 400);
    }

    const saved = await mongoose.connection.collection("events")
        .findOne({ code: event.code });

    assert.equal(saved.seats, 10);
});

test("adding seats to a missing event returns 404", async () => {
    const missingId = new mongoose.Types.ObjectId().toString();
    const response = await addSeats(missingId, 5, makeAdminToken());

    assert.equal(response.status, 404);
    assert.equal(response.body.message, "Event not found.");
});


test("booking 2 tickets saves a ₹1000 booking and leaves 8 seats", async (t) => {
    const event = await createTestEvent(t);
    const eventId = new mongoose.Types.ObjectId(event._id);
    const bookings = mongoose.connection.collection("bookings");

    t.after(() => bookings.deleteMany({ eventId }));

    const response = await request(app)
        .post(`/api/events/${event._id}/book`)
        .set("Authorization", `Bearer ${token}`)
        .send({ tickets: 2 });

    assert.equal(response.status, 201);

    const booking = await bookings.findOne({ eventId });
    assert.ok(booking, "The booking should be saved in MongoDB");

    const customer = jwt.verify(token, process.env.JWT_SECRET, {
        algorithms: ["HS256"]
    });

    assert.equal(booking.userId.toString(), customer.sub);
    assert.equal(booking.tickets, 2);
    assert.equal(booking.totalPrice, 1000);
    assert.equal(booking.status, "confirmed");
    assert.ok(booking.bookedAt instanceof Date);

    const updatedEvent = await mongoose.connection.collection("events")
        .findOne({ _id: eventId });

    assert.equal(updatedEvent.seats, 8);
});


test("requesting more tickets than available leaves seats and bookings unchanged", async (t) => {
    const event = await createTestEvent(t);
    const eventId = new mongoose.Types.ObjectId(event._id);
    const bookings = mongoose.connection.collection("bookings");

    t.after(() => bookings.deleteMany({ eventId }));

    const response = await request(app)
        .post(`/api/events/${event._id}/book`)
        .set("Authorization", `Bearer ${token}`)
        .send({ tickets: 11 });

    assert.equal(response.status, 409);

    const savedEvent = await mongoose.connection.collection("events")
        .findOne({ _id: eventId });

    assert.equal(savedEvent.seats, 10);
    assert.equal(await bookings.countDocuments({ eventId }), 0);
});


test("My Bookings returns only the logged-in customer's bookings", async (t) => {
    const event = await createTestEvent(t);
    const eventId = new mongoose.Types.ObjectId(event._id);
    const bookings = mongoose.connection.collection("bookings");

    t.after(() => bookings.deleteMany({ eventId }));

    const otherToken = jwt.sign(
        { sub: new mongoose.Types.ObjectId().toString(), role: "customer" },
        process.env.JWT_SECRET,
        { algorithm: "HS256", expiresIn: "1h" }
    );

    // First customer books 2 tickets.
    const mine = await request(app)
        .post(`/api/events/${event._id}/book`)
        .set("Authorization", `Bearer ${token}`)
        .send({ tickets: 2 });

    assert.equal(mine.status, 201);

    // Second customer books 1 ticket for the same event.
    const other = await request(app)
        .post(`/api/events/${event._id}/book`)
        .set("Authorization", `Bearer ${otherToken}`)
        .send({ tickets: 1 });

    assert.equal(other.status, 201);

    // First customer opens My Bookings.
    const response = await request(app)
        .get("/api/bookings/me")
        .set("Authorization", `Bearer ${token}`);

    assert.equal(response.status, 200);
    assert.equal(response.body.length, 1);

    const booking = response.body[0];
    assert.equal(booking._id, mine.body._id);
    assert.equal(booking.tickets, 2);
    assert.equal(booking.totalPrice, 1000);
    assert.equal(booking.status, "confirmed");
    assert.equal(booking.eventId.name, "College Music Night");
});

test("My Bookings requires login", async () => {
    const response = await request(app).get("/api/bookings/me");
    assert.equal(response.status, 401);
});

async function bookTwoTickets(t) {
    const event = await createTestEvent(t);
    const eventId = new mongoose.Types.ObjectId(event._id);
    const bookings = mongoose.connection.collection("bookings");

    t.after(() => bookings.deleteMany({ eventId }));

    const response = await request(app)
        .post(`/api/events/${event._id}/book`)
        .set("Authorization", `Bearer ${token}`)
        .send({ tickets: 2 });

    assert.equal(response.status, 201);

    return { eventId, bookingId: response.body._id };
}

function cancelBooking(bookingId, customerToken) {
    return request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set("Authorization", `Bearer ${customerToken}`);
}


test("cancelling a booking twice restores the seats only once", async (t) => {
    const { eventId, bookingId } = await bookTwoTickets(t);

    // Simulate two Cancel clicks reaching the server together.
    const responses = await Promise.all([
        cancelBooking(bookingId, token),
        cancelBooking(bookingId, token)
    ]);

    const statuses = responses.map(response => response.status).sort();
    assert.deepEqual(statuses, [200, 409]);

    const event = await mongoose.connection.collection("events")
        .findOne({ _id: eventId });

    assert.equal(event.seats, 10);

    const history = await request(app)
        .get("/api/bookings/me")
        .set("Authorization", `Bearer ${token}`);

    assert.equal(history.status, 200);
    const booking = history.body.find(item => item._id === bookingId);
    assert.ok(booking, "The cancelled booking should remain in My Bookings");
    assert.equal(booking.status, "cancelled");
});

test("another customer cannot cancel my booking", async (t) => {
    const { eventId, bookingId } = await bookTwoTickets(t);

    const otherToken = jwt.sign(
        { sub: new mongoose.Types.ObjectId().toString(), role: "customer" },
        process.env.JWT_SECRET,
        { algorithm: "HS256", expiresIn: "1h" }
    );

    const response = await cancelBooking(bookingId, otherToken);
    assert.equal(response.status, 404);

    const event = await mongoose.connection.collection("events")
        .findOne({ _id: eventId });

    assert.equal(event.seats, 8);
});

test("a customer cannot cancel after the event starts", async (t) => {
    const { eventId, bookingId } = await bookTwoTickets(t);
    const events = mongoose.connection.collection("events");

    // Move the start time into the past after making a valid booking.
    await events.updateOne(
        { _id: eventId },
        { $set: { starts: new Date(Date.now() - 60000) } }
    );

    const response = await cancelBooking(bookingId, token);
    assert.equal(response.status, 409);

    const event = await events.findOne({ _id: eventId });
    assert.equal(event.seats, 8);

    const booking = await mongoose.connection.collection("bookings")
        .findOne({ _id: new mongoose.Types.ObjectId(bookingId) });

    assert.equal(booking.status, "confirmed");
});

test("event search combines text, date and price filters", async (t) => {
    const day = "2099-06-15";
    const name = `Campus Fest ${randomUUID()}`;
    const codes = [];

    t.after(() => mongoose.connection.collection("events")
        .deleteMany({ code: { $in: codes } }));

    async function addSearchEvent(venue, price, starts) {
        const event = {
            ...makeEvent(),
            name,
            venue,
            price,
            starts
        };

        codes.push(event.code);
        const response = await createEvent(event, makeAdminToken());
        assert.equal(response.status, 201);
        return event.code;
    }

    const expectedCode = await addSearchEvent("Kolkata", 500, `${day}T18:00:00Z`);
    await addSearchEvent("Delhi", 500, `${day}T18:00:00Z`);
    await addSearchEvent("Kolkata", 600, `${day}T18:00:00Z`);
    await addSearchEvent("Kolkata", 500, "2099-06-16T09:00:00Z");

    const response = await request(app)
        .get("/api/events/search")
        .set("Authorization", `Bearer ${token}`)
        .query({
            name: name.toLowerCase(),
            venue: "kolkata",
            category: "concert",
            from: day,
            to: day,
            min: "500",
            max: "500"
        });

    assert.equal(response.status, 200);
    assert.deepEqual(response.body.map(event => event.code), [expectedCode]);
});

test("event search rejects an invalid price or date range", async () => {
    const invalidFilters = [
        { min: "600", max: "500" },
        { min: "abc" },
        { from: "2099-06-16", to: "2099-06-15" },
        { from: "2099-02-30" }
    ];

    for (const filters of invalidFilters) {
        const response = await request(app)
            .get("/api/events/search")
            .set("Authorization", `Bearer ${token}`)
            .query(filters);

        assert.equal(response.status, 400);
    }
});

function editEvent(event, changes, userToken) {
    const details = {
        code: event.code,
        name: event.name,
        venue: event.venue,
        category: event.category,
        starts: event.starts,
        price: event.price,
        ...changes
    };

    return request(app)
        .put(`/api/events/${event._id}`)
        .set("Authorization", `Bearer ${userToken}`)
        .send(details);
}

test("an admin can change the venue and price without changing seats", async (t) => {
    const event = await createTestEvent(t);

    const response = await editEvent(
        event,
        { venue: "Pune", price: 650 },
        makeAdminToken()
    );

    assert.equal(response.status, 200);

    const saved = await mongoose.connection.collection("events")
        .findOne({ code: event.code });

    assert.equal(saved.venue, "Pune");
    assert.equal(saved.price, 650);
    assert.equal(saved.seats, 10);
});

test("a customer cannot edit an event", async (t) => {
    const event = await createTestEvent(t);

    const response = await editEvent(event, { price: 1 }, token);

    assert.equal(response.status, 403);

    const saved = await mongoose.connection.collection("events")
        .findOne({ code: event.code });

    assert.equal(saved.price, 500);
});

test("an admin cannot change an event code to another event's code", async (t) => {
    const first = await createTestEvent(t);
    const second = await createTestEvent(t);

    const response = await editEvent(
        second,
        { code: first.code, price: 100 },
        makeAdminToken()
    );

    assert.equal(response.status, 409);

    const saved = await mongoose.connection.collection("events")
        .findOne({ _id: new mongoose.Types.ObjectId(second._id) });

    assert.equal(saved.code, second.code);
    assert.equal(saved.price, 500);
});


function deleteEvent(eventId, userToken) {
    return request(app)
        .delete(`/api/events/${eventId}`)
        .set("Authorization", `Bearer ${userToken}`);
}

test("an admin can delete an event with no bookings", async (t) => {
    const event = await createTestEvent(t);

    const response = await deleteEvent(event._id, makeAdminToken());
    assert.equal(response.status, 204);

    const saved = await mongoose.connection.collection("events")
        .findOne({ code: event.code });

    assert.equal(saved, null);
});

test("a customer cannot delete an event", async (t) => {
    const event = await createTestEvent(t);

    const response = await deleteEvent(event._id, token);
    assert.equal(response.status, 403);

    const saved = await mongoose.connection.collection("events")
        .findOne({ code: event.code });

    assert.ok(saved, "The event should still exist");
});

test("an admin cannot delete an event with a confirmed booking", async (t) => {
    const { eventId, bookingId } = await bookTwoTickets(t);

    const response = await deleteEvent(eventId.toString(), makeAdminToken());
    assert.equal(response.status, 409);

    const saved = await mongoose.connection.collection("events")
        .findOne({ _id: eventId });

    assert.ok(saved, "The event should still exist");
    assert.equal(saved.seats, 8);

    // Once the customer cancels, deletion should succeed.
    const cancelled = await cancelBooking(bookingId, token);
    assert.equal(cancelled.status, 200);

    const deleted = await deleteEvent(eventId.toString(), makeAdminToken());
    assert.equal(deleted.status, 204);
});