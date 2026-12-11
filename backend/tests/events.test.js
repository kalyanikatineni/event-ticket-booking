
const request = require("supertest");
const app = require("../server");
const db = require("../src/config/database");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

describe("Events API", () => {
  let adminToken;
  let userToken;
  let eventId;
  let userId;

  beforeEach(() => {
    db.prepare("DELETE FROM bookings").run();
    db.prepare("DELETE FROM events").run();
    db.prepare("DELETE FROM users").run();

    const hashedPassword = bcrypt.hashSync("Password123", 10);

    const adminResult = db.prepare(`
      INSERT INTO users (name, email, password, role)
      VALUES (?, ?, ?, ?)
    `).run("Admin", "admin@example.com", hashedPassword, "admin");

    const userResult = db.prepare(`
      INSERT INTO users (name, email, password, role)
      VALUES (?, ?, ?, ?)
    `).run("User", "user@example.com", hashedPassword, "user");

    userId = Number(userResult.lastInsertRowid);

    const secret =
      process.env.JWT_SECRET || "development-secret-change-me";

    adminToken = jwt.sign(
      { id: adminResult.lastInsertRowid, email: "admin@example.com", role: "admin" },
      secret,
      { expiresIn: "1d" }
    );

    userToken = jwt.sign(
      { id: userId, email: "user@example.com", role: "user" },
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
      "EVTBASE",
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

  test("should return all events", async () => {
    const response = await request(app).get("/api/events");

    expect(response.statusCode).toBe(200);
    expect(Array.isArray(response.body)).toBe(true);
  });

  test("should reject event creation without authentication", async () => {
    const response = await request(app)
      .post("/api/events")
      .send({
        event_code: "EVT001",
        name: "Music Concert",
        venue: "Hyderabad",
        category: "Music",
        event_date: "2027-01-15",
        price: 500,
        total_seats: 100
      });

    expect(response.statusCode).toBe(401);
  });

  test("should reject event creation by normal user", async () => {
    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${userToken}`)
      .send({
        event_code: "EVT002",
        name: "Music Concert",
        venue: "Hyderabad",
        category: "Music",
        event_date: "2027-01-15",
        price: 500,
        total_seats: 100
      });

    expect(response.statusCode).toBe(403);
  });

  test("should create an event successfully as admin", async () => {
    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        event_code: "EVT003",
        name: "Music Concert",
        venue: "Hyderabad",
        category: "Music",
        event_date: "2027-01-15",
        price: 500,
        total_seats: 100
      });

    expect(response.statusCode).toBe(201);
    expect(response.body.message).toBe("Event created successfully");
  });

  test("should reject duplicate event code", async () => {
    const event = {
      event_code: "EVT004",
      name: "Music Concert",
      venue: "Hyderabad",
      category: "Music",
      event_date: "2027-01-15",
      price: 500,
      total_seats: 100
    };

    await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send(event);

    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send(event);

    expect(response.statusCode).toBe(409);
    expect(response.body.message).toBe("Event code already exists");
  });

  test("should update an event successfully as admin", async () => {
    const response = await request(app)
      .put(`/api/events/${eventId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        name: "Updated Concert",
        venue: "Warangal",
        category: "Music",
        event_date: "2027-02-15",
        price: 700,
        total_seats: 120
      });

    expect(response.statusCode).toBe(200);
    expect(response.body.message).toBe("Event updated successfully");

    const updatedEvent = db.prepare(
      "SELECT * FROM events WHERE id = ?"
    ).get(eventId);

    expect(updatedEvent.name).toBe("Updated Concert");
    expect(updatedEvent.price).toBe(700);
    expect(updatedEvent.total_seats).toBe(120);
  });

  test("should reject event update by normal user", async () => {
    const response = await request(app)
      .put(`/api/events/${eventId}`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({
        name: "Updated Concert",
        venue: "Warangal",
        category: "Music",
        event_date: "2027-02-15",
        price: 700,
        total_seats: 120
      });

    expect(response.statusCode).toBe(403);
  });

  test("should reject reducing seats below already booked seats", async () => {
    db.prepare(`
      INSERT INTO bookings (user_id, event_id, tickets, total_price)
      VALUES (?, ?, ?, ?)
    `).run(userId, eventId, 2, 1000);

    db.prepare(`
      UPDATE events
      SET available_seats = 98
      WHERE id = ?
    `).run(eventId);

    const response = await request(app)
      .put(`/api/events/${eventId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        name: "Updated Concert",
        venue: "Warangal",
        category: "Music",
        event_date: "2027-02-15",
        price: 700,
        total_seats: 1
      });

    expect(response.statusCode).toBe(400);
  });

  test("should delete an event successfully as admin", async () => {
    const response = await request(app)
      .delete(`/api/events/${eventId}`)
      .set("Authorization", `Bearer ${adminToken}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.message).toBe("Event deleted successfully");

    const deletedEvent = db.prepare(
      "SELECT * FROM events WHERE id = ?"
    ).get(eventId);

    expect(deletedEvent).toBeUndefined();
  });

  test("should reject deleting an event with booking records", async () => {
    db.prepare(`
      INSERT INTO bookings (user_id, event_id, tickets, total_price)
      VALUES (?, ?, ?, ?)
    `).run(userId, eventId, 2, 1000);

    const response = await request(app)
      .delete(`/api/events/${eventId}`)
      .set("Authorization", `Bearer ${adminToken}`);

    expect(response.statusCode).toBe(409);
    expect(response.body.message).toBe(
      "Cannot delete an event with booking records"
    );
  });
});
