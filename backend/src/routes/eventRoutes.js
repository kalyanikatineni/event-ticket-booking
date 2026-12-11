
const express = require("express");
const db = require("../config/database");
const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");

const router = express.Router();

// GET ALL EVENTS AND SEARCH EVENTS
router.get("/", (req, res) => {
  try {
    const { search, category, venue } = req.query;

    let query = "SELECT * FROM events WHERE 1=1";
    const params = [];

    if (search) {
      query += " AND (name LIKE ? OR event_code LIKE ?)";
      params.push(`%${search}%`, `%${search}%`);
    }

    if (category) {
      query += " AND category = ?";
      params.push(category);
    }

    if (venue) {
      query += " AND venue LIKE ?";
      params.push(`%${venue}%`);
    }

    query += " ORDER BY event_date ASC";

    const events = db.prepare(query).all(...params);

    return res.status(200).json(events);
  } catch (error) {
    return res.status(500).json({
      message: "Failed to fetch events"
    });
  }
});

// CREATE EVENT (ADMIN ONLY)
router.post("/", authMiddleware, adminMiddleware, (req, res) => {
  const {
    event_code,
    name,
    venue,
    category,
    event_date,
    price,
    total_seats
  } = req.body;

  if (
    !event_code || !name || !venue ||
    !category || !event_date ||
    price === undefined || total_seats === undefined
  ) {
    return res.status(400).json({
      message: "All event fields are required"
    });
  }

  if (
    typeof price !== "number" ||
    price < 0 ||
    !Number.isInteger(total_seats) ||
    total_seats < 1
  ) {
    return res.status(400).json({
      message: "Invalid price or total seats"
    });
  }

  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(event_date) ||
    Number.isNaN(Date.parse(event_date))
  ) {
    return res.status(400).json({
      message: "Invalid event date"
    });
  }

  if (new Date(event_date + "T23:59:59") <= new Date()) {
    return res.status(400).json({
      message: "Event date must be in the future"
    });
  }

  try {
    db.prepare(`
      INSERT INTO events (
        event_code, name, venue, category,
        event_date, price, total_seats, available_seats
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      event_code, name, venue, category,
      event_date, price, total_seats, total_seats
    );

    return res.status(201).json({
      message: "Event created successfully"
    });
  } catch (error) {
    if (error.code === "SQLITE_CONSTRAINT_UNIQUE") {
      return res.status(409).json({
        message: "Event code already exists"
      });
    }

    return res.status(500).json({
      message: "Failed to create event"
    });
  }
});

// UPDATE EVENT (ADMIN ONLY)
router.put("/:id", authMiddleware, adminMiddleware, (req, res) => {
  const eventId = Number(req.params.id);

  if (!Number.isInteger(eventId) || eventId < 1) {
    return res.status(400).json({
      message: "Invalid event ID"
    });
  }

  const {
    name,
    venue,
    category,
    event_date,
    price,
    total_seats
  } = req.body;

  if (
    !name || !venue || !category || !event_date ||
    price === undefined || total_seats === undefined
  ) {
    return res.status(400).json({
      message: "All event fields are required"
    });
  }

  if (
    typeof price !== "number" ||
    price < 0 ||
    !Number.isInteger(total_seats) ||
    total_seats < 1
  ) {
    return res.status(400).json({
      message: "Invalid price or total seats"
    });
  }

  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(event_date) ||
    Number.isNaN(Date.parse(event_date))
  ) {
    return res.status(400).json({
      message: "Invalid event date"
    });
  }

  if (new Date(event_date + "T23:59:59") <= new Date()) {
    return res.status(400).json({
      message: "Event date must be in the future"
    });
  }

  try {
    const updateEvent = db.transaction(() => {
      const event = db.prepare(
        "SELECT * FROM events WHERE id = ?"
      ).get(eventId);

      if (!event) {
        return false;
      }

      const bookedSeats = event.total_seats - event.available_seats;

      if (total_seats < bookedSeats) {
        return "INVALID_SEATS";
      }

      db.prepare(`
        UPDATE events
        SET name = ?,
            venue = ?,
            category = ?,
            event_date = ?,
            price = ?,
            total_seats = ?,
            available_seats = ?
        WHERE id = ?
      `).run(
        name,
        venue,
        category,
        event_date,
        price,
        total_seats,
        total_seats - bookedSeats,
        eventId
      );

      return true;
    });

    const result = updateEvent();

    if (result === false) {
      return res.status(404).json({
        message: "Event not found"
      });
    }

    if (result === "INVALID_SEATS") {
      return res.status(400).json({
        message: "Total seats cannot be less than booked seats"
      });
    }

    return res.status(200).json({
      message: "Event updated successfully"
    });

  } catch (error) {
    return res.status(500).json({
      message: "Failed to update event"
    });
  }
});

// DELETE EVENT (ADMIN ONLY)
router.delete("/:id", authMiddleware, adminMiddleware, (req, res) => {
  const eventId = Number(req.params.id);

  if (!Number.isInteger(eventId) || eventId < 1) {
    return res.status(400).json({
      message: "Invalid event ID"
    });
  }

  try {
    const event = db.prepare(
      "SELECT id FROM events WHERE id = ?"
    ).get(eventId);

    if (!event) {
      return res.status(404).json({
        message: "Event not found"
      });
    }

    const existingBookings = db.prepare(
      "SELECT id FROM bookings WHERE event_id = ?"
    ).get(eventId);

    if (existingBookings) {
      return res.status(409).json({
        message: "Cannot delete an event with booking records"
      });
    }

    db.prepare(
      "DELETE FROM events WHERE id = ?"
    ).run(eventId);

    return res.status(200).json({
      message: "Event deleted successfully"
    });

  } catch (error) {
    return res.status(500).json({
      message: "Failed to delete event"
    });
  }
});

module.exports = router;
