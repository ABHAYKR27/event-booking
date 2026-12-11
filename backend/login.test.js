const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { randomUUID, randomBytes } = require("node:crypto");
const mongoose = require("mongoose");
const request = require("supertest");
const jwt = require("jsonwebtoken");
const app = require("./app");

const customer = {
    email: `login-${randomUUID()}@example.test`,
    password: "PracticePass123"
};

let customerId;

before(async () => {
    // This temporary signing key is only for this test run.
    process.env.JWT_SECRET = randomBytes(32).toString("hex");

    await mongoose.connect("mongodb://127.0.0.1:27017/event_booking_test");

    // Register one customer so both login tests can use the same account.
    const response = await request(app)
        .post("/api/auth/register")
        .send(customer);

    assert.equal(response.status, 201);
    customerId = response.body.id;
});

after(async () => {
    await mongoose.connection.collection("users").deleteOne({
        email: customer.email
    });
    await mongoose.disconnect();
});

test("correct password returns a signed token for this customer", async () => {
    const response = await request(app)
        .post("/api/auth/login")
        .send(customer);

    assert.equal(response.status, 200);

    const payload = jwt.verify(response.body.token, process.env.JWT_SECRET, {
        algorithms: ["HS256"]
    });

    assert.equal(payload.sub, customerId);
    assert.equal(payload.role, "customer");
    assert.equal(payload.exp - payload.iat, 3600);
});

test("wrong password returns 401", async () => {
    const response = await request(app)
        .post("/api/auth/login")
        .send({
            email: customer.email,
            password: "WrongPassword123"
        });

    assert.equal(response.status, 401);
    assert.equal(response.body.token, undefined);
});