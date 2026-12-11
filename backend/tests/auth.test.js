
const request = require("supertest");
const app = require("../server");
const db = require("../src/config/database");

// Clean database before every test
beforeEach(() => {
  db.prepare("DELETE FROM bookings").run();
  db.prepare("DELETE FROM users").run();
});

describe("User Registration", () => {

  test("should register a new user successfully", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Test User",
        email: "test@example.com",
        password: "Password123"
      });

    expect(response.statusCode).toBe(201);
    expect(response.body.message).toBe(
      "User registered successfully"
    );
  });

  test("should reject registration with missing fields", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Test User"
      });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe(
      "All fields are required"
    );
  });

  test("should reject duplicate email registration", async () => {
    await request(app)
      .post("/api/auth/register")
      .send({
        name: "First User",
        email: "duplicate@example.com",
        password: "Password123"
      });

    const response = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Another User",
        email: "duplicate@example.com",
        password: "Password123"
      });

    expect(response.statusCode).toBe(409);
    expect(response.body.message).toBe(
      "Email already registered"
    );
  });

});

describe("User Login", () => {

  beforeEach(async () => {
    await request(app)
      .post("/api/auth/register")
      .send({
        name: "Login User",
        email: "login@example.com",
        password: "Password123"
      });
  });

  test("should login successfully with valid credentials", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: "login@example.com",
        password: "Password123"
      });

    expect(response.statusCode).toBe(200);
    expect(response.body.message).toBe("Login successful");
    expect(response.body.token).toBeDefined();
  });

  test("should reject login with incorrect password", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: "login@example.com",
        password: "WrongPassword123"
      });

    expect(response.statusCode).toBe(401);
    expect(response.body.message).toBe(
      "Invalid email or password"
    );
  });

  test("should reject login with unregistered email", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: "unknown@example.com",
        password: "Password123"
      });

    expect(response.statusCode).toBe(401);
    expect(response.body.message).toBe(
      "Invalid email or password"
    );
  });

});
