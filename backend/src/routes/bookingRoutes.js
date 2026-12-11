
const express = require("express");
const db = require("../config/database");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

// BOOK TICKETS
router.post("/", authMiddleware, (req, res) => {
  const { event_id, tickets } = req.body;

  if (
    !Number.isInteger(event_id) ||
    !Number.isInteger(tickets) ||
    tickets < 1
  ) {
    return res.status(400).json({
      message: "Valid event ID and ticket quantity are required"
    });
  }

  try {
    const bookTickets = db.transaction(() => {
      const event = db.prepare(
        "SELECT * FROM events WHERE id = ?"
      ).get(event_id);

      if (!event) {
        return {
          status: 404,
          message: "Event not found"
        };
      }

      const today = new Date();
      const todayString =
        `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

      if (event.event_date < todayString) {
        return {
          status: 400,
          message: "Cannot book tickets for past events"
        };
      }

      if (event.available_seats < tickets) {
        return {
          status: 400,
          message: "Not enough seats available"
        };
      }

      const totalPrice = event.price * tickets;

      const result = db.prepare(`
        INSERT INTO bookings (
          user_id, event_id, tickets, total_price
        )
        VALUES (?, ?, ?, ?)
      `).run(
        req.user.id,
        event_id,
        tickets,
        totalPrice
      );

      db.prepare(`
        UPDATE events
        SET available_seats = available_seats - ?
        WHERE id = ?
      `).run(tickets, event_id);

      return {
        status: 201,
        message: "Tickets booked successfully",
        booking: {
          id: result.lastInsertRowid,
          event_id,
          tickets,
          total_price: totalPrice,
          status: "confirmed"
        }
      };
    });

    const result = bookTickets();

    return res.status(result.status).json(result);

  } catch (error) {
    return res.status(500).json({
      message: "Booking failed"
    });
  }
});

// GET LOGGED-IN USER'S BOOKINGS
router.get("/my", authMiddleware, (req, res) => {
  try {
    const bookings = db.prepare(`
      SELECT
        bookings.id,
        bookings.event_id,
        events.name AS event_name,
        events.venue,
        events.event_date,
        bookings.tickets,
        bookings.total_price,
        bookings.status,
        bookings.booked_at
      FROM bookings
      JOIN events ON bookings.event_id = events.id
      WHERE bookings.user_id = ?
      ORDER BY bookings.booked_at DESC
    `).all(req.user.id);

    return res.status(200).json(bookings);

  } catch (error) {
    return res.status(500).json({
      message: "Failed to fetch bookings"
    });
  }
});

// CANCEL A BOOKING
router.delete("/:bookingId", authMiddleware, (req, res) => {
  const bookingId = Number(req.params.bookingId);

  if (!Number.isInteger(bookingId) || bookingId < 1) {
    return res.status(400).json({
      message: "Invalid booking ID"
    });
  }

  try {
    const cancelBooking = db.transaction(() => {
      const booking = db.prepare(`
        SELECT bookings.*, events.event_date
        FROM bookings
        JOIN events ON bookings.event_id = events.id
        WHERE bookings.id = ?
      `).get(bookingId);

      if (!booking) {
        return {
          status: 404,
          message: "Booking not found"
        };
      }

      if (booking.user_id !== req.user.id) {
        return {
          status: 403,
          message: "You can only cancel your own bookings"
        };
      }

      if (booking.status === "cancelled") {
        return {
          status: 400,
          message: "Booking is already cancelled"
        };
      }

      const today = new Date();
      const todayString =
        `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

      if (booking.event_date < todayString) {
        return {
          status: 400,
          message: "Cannot cancel booking for a past event"
        };
      }

      db.prepare(`
        UPDATE bookings
        SET status = 'cancelled'
        WHERE id = ?
      `).run(bookingId);

      db.prepare(`
        UPDATE events
        SET available_seats = available_seats + ?
        WHERE id = ?
      `).run(booking.tickets, booking.event_id);

      return {
        status: 200,
        message: "Booking cancelled successfully"
      };
    });

    const result = cancelBooking();

    return res.status(result.status).json(result);

  } catch (error) {
    return res.status(500).json({
      message: "Cancellation failed"
    });
  }
});

module.exports = router;
