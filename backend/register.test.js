const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const request = require("supertest");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const app = require("./app");

const email = `abhay-${randomUUID()}@example.test`;
const password = "PracticePass123";

before(async () => {
    await mongoose.connect("mongodb://127.0.0.1:27017/event_booking_test");
});

after(async () => {
    await mongoose.connection.collection("users").deleteOne({ email });
    await mongoose.disconnect();
});

test("registers a customer and saves a hashed password", async () => {
    const response = await request(app)
        .post("/api/auth/register")
        .send({ email, password });

    assert.equal(response.status, 201);
    assert.equal(response.body.email, email);
    assert.equal(response.body.role, "customer");
    assert.equal(response.body.passwordHash, undefined);

    const savedUser = await mongoose.connection.collection("users").findOne({ email });

    assert.ok(savedUser, "The customer should exist in MongoDB");
    assert.ok(await bcrypt.compare(password, savedUser.passwordHash));
});


test("rejects a second registration with the same email", async () => {
    const duplicateEmail = `repeat-${randomUUID()}@example.test`;
    const customer = { email: duplicateEmail, password: "PracticePass123" };

    try {
        const first = await request(app)
            .post("/api/auth/register")
            .send(customer);

        assert.equal(first.status, 201);

        const second = await request(app)
            .post("/api/auth/register")
            .send(customer);

        assert.equal(second.status, 409);

        const count = await mongoose.connection
            .collection("users")
            .countDocuments({ email: duplicateEmail });

        assert.equal(count, 1);
    } finally {
        await mongoose.connection
            .collection("users")
            .deleteMany({ email: duplicateEmail });
    }
});