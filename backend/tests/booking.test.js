
const request = require("supertest");
const app = require("../server");
const db = require("../src/config/database");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

describe("Booking API", () => {
  let userToken;
  let otherUserToken;
  let eventId;
  let bookingId;

  beforeEach(() => {
    db.prepare("DELETE FROM bookings").run();
    db.prepare("DELETE FROM events").run();
    db.prepare("DELETE FROM users").run();

    const hashedPassword = bcrypt.hashSync("Password123", 10);

    const user = db.prepare(`
      INSERT INTO users (name, email, password)
      VALUES (?, ?, ?)
    `).run("Test User", "test@example.com", hashedPassword);

    const otherUser = db.prepare(`
      INSERT INTO users (name, email, password)
      VALUES (?, ?, ?)
    `).run("Other User", "other@example.com", hashedPassword);

    const secret =
      process.env.JWT_SECRET || "development-secret-change-me";

    userToken = jwt.sign(
      { id: user.lastInsertRowid, role: "user" },
      secret,
      { expiresIn: "1d" }
    );

    otherUserToken = jwt.sign(
      { id: otherUser.lastInsertRowid, role: "user" },
      secret,
      { expiresIn: "1d" }
    );

    const event = db.prepare(`
      INSERT INTO events (
        event_code, name, venue, category,
        event_date, price, total_seats, available_seats
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      "EVT100",
      "Music Concert",
      "Hyderabad",
      "Music",
      "2027-01-15",
      500,
      100,
      100
    );

    eventId = Number(event.lastInsertRowid);
  });

  test("should book tickets successfully", async () => {
    const response = await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${userToken}`)
      .send({
        event_id: eventId,
        tickets: 2
      });

    expect(response.statusCode).toBe(201);
    expect(response.body.message).toBe("Tickets booked successfully");
    expect(response.body.booking.total_price).toBe(1000);

    const event = db.prepare(
      "SELECT available_seats FROM events WHERE id = ?"
    ).get(eventId);

    expect(event.available_seats).toBe(98);
  });

  test("should reject booking without authentication", async () => {
    const response = await request(app)
      .post("/api/bookings")
      .send({
        event_id: eventId,
        tickets: 2
      });

    expect(response.statusCode).toBe(401);
  });

  test("should reject invalid ticket quantity", async () => {
    const response = await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${userToken}`)
      .send({
        event_id: eventId,
        tickets: 0
      });

    expect(response.statusCode).toBe(400);
  });

  test("should reject booking when seats are unavailable", async () => {
    const response = await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${userToken}`)
      .send({
        event_id: eventId,
        tickets: 101
      });

    expect(response.statusCode).toBe(400);
  });

  test("should return only logged-in user's bookings", async () => {
    await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${userToken}`)
      .send({
        event_id: eventId,
        tickets: 2
      });

    const response = await request(app)
      .get("/api/bookings/my")
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.length).toBe(1);
    expect(response.body[0].event_name).toBe("Music Concert");
  });

  test("should cancel booking and return seats", async () => {
    const bookingResponse = await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${userToken}`)
      .send({
        event_id: eventId,
        tickets: 2
      });

    bookingId = bookingResponse.body.booking.id;

    const response = await request(app)
      .delete(`/api/bookings/${bookingId}`)
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.message).toBe("Booking cancelled successfully");

    const event = db.prepare(
      "SELECT available_seats FROM events WHERE id = ?"
    ).get(eventId);

    expect(event.available_seats).toBe(100);
  });

  test("should reject cancellation by another user", async () => {
    const bookingResponse = await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${userToken}`)
      .send({
        event_id: eventId,
        tickets: 2
      });

    bookingId = bookingResponse.body.booking.id;

    const response = await request(app)
      .delete(`/api/bookings/${bookingId}`)
      .set("Authorization", `Bearer ${otherUserToken}`);

    expect(response.statusCode).toBe(403);
  });

  test("should reject cancellation of an already cancelled booking", async () => {
    const bookingResponse = await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${userToken}`)
      .send({
        event_id: eventId,
        tickets: 2
      });

    bookingId = bookingResponse.body.booking.id;

    await request(app)
      .delete(`/api/bookings/${bookingId}`)
      .set("Authorization", `Bearer ${userToken}`);

    const response = await request(app)
      .delete(`/api/bookings/${bookingId}`)
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.statusCode).toBe(400);
  });
});
