
const db = require("./database");

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'user'
      CHECK(role IN ('user', 'admin')),
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    event_code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    venue TEXT NOT NULL,
    category TEXT NOT NULL,
    event_date TEXT NOT NULL,
    price REAL NOT NULL CHECK(price >= 0),
    total_seats INTEGER NOT NULL CHECK(total_seats >= 0),
    available_seats INTEGER NOT NULL CHECK(available_seats >= 0),
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS bookings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    event_id INTEGER NOT NULL,
    tickets INTEGER NOT NULL CHECK(tickets >= 1),
    total_price REAL NOT NULL,
    status TEXT NOT NULL DEFAULT 'confirmed'
      CHECK(status IN ('confirmed', 'cancelled')),
    booked_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id),
    FOREIGN KEY(event_id) REFERENCES events(id)
  );
`);

console.log("Database tables created successfully!");
