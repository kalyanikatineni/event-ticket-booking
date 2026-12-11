
import { useEffect, useState } from "react";
import "./App.css";

const API = "http://localhost:5000/api";

const emptyEvent = {
  event_code: "",
  name: "",
  venue: "",
  category: "",
  event_date: "",
  price: "",
  total_seats: ""
};

function App() {
  const [token, setToken] = useState(localStorage.getItem("token") || "");
  const [user, setUser] = useState(
    JSON.parse(localStorage.getItem("user") || "null")
  );

  const [events, setEvents] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");
  const [page, setPage] = useState("events");
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: ""
  });

  const [isLogin, setIsLogin] = useState(true);
  const [bookingTickets, setBookingTickets] = useState({});
  const [newEvent, setNewEvent] = useState(emptyEvent);
  const [editingEventId, setEditingEventId] = useState(null);

  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`
  };

  async function loadEvents() {
    try {
      const response = await fetch(
        `${API}/events?search=${encodeURIComponent(search)}`
      );
      const data = await response.json();

      if (!response.ok) throw new Error(data.message);

      setEvents(data);
    } catch (error) {
      setMessage(error.message || "Unable to load events");
    }
  }

  async function loadBookings() {
    if (!token) return;

    try {
      const response = await fetch(`${API}/bookings/my`, {
        headers
      });

      const data = await response.json();

      if (!response.ok) throw new Error(data.message);

      setBookings(data);
    } catch (error) {
      setMessage(error.message || "Unable to load bookings");
    }
  }

  useEffect(() => {
    loadEvents();
  }, [search]);

  useEffect(() => {
    if (token) {
      loadBookings();
    }
  }, [token]);

  async function handleAuth(event) {
    event.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const endpoint = isLogin ? "login" : "register";

      const response = await fetch(`${API}/auth/${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form)
      });

      const data = await response.json();

      if (!response.ok) throw new Error(data.message);

      if (isLogin) {
        setToken(data.token);
        setUser(data.user);
        localStorage.setItem("token", data.token);
        localStorage.setItem("user", JSON.stringify(data.user));
        setMessage("Welcome back!");
        setPage("events");
      } else {
        setMessage("Registration successful! Please login.");
        setIsLogin(true);
        setForm({ name: "", email: form.email, password: "" });
      }
    } catch (error) {
      setMessage(error.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setToken("");
    setUser(null);
    setBookings([]);
    setPage("events");
    setMessage("Logged out successfully");
  }

  async function bookEvent(eventId) {
    const tickets = Number(bookingTickets[eventId] || 1);

    try {
      const response = await fetch(`${API}/bookings`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          event_id: eventId,
          tickets
        })
      });

      const data = await response.json();

      if (!response.ok) throw new Error(data.message);

      setMessage("Tickets booked successfully!");
      loadEvents();
      loadBookings();
    } catch (error) {
      setMessage(error.message || "Booking failed");
    }
  }

  async function cancelBooking(bookingId) {
    try {
      const response = await fetch(`${API}/bookings/${bookingId}`, {
        method: "DELETE",
        headers
      });

      const data = await response.json();

      if (!response.ok) throw new Error(data.message);

      setMessage("Booking cancelled successfully!");
      loadBookings();
      loadEvents();
    } catch (error) {
      setMessage(error.message || "Cancellation failed");
    }
  }

  async function saveEvent(event) {
    event.preventDefault();

    const isEditing = editingEventId !== null;

    try {
      const response = await fetch(
        isEditing
          ? `${API}/events/${editingEventId}`
          : `${API}/events`,
        {
          method: isEditing ? "PUT" : "POST",
          headers,
          body: JSON.stringify({
            ...newEvent,
            price: Number(newEvent.price),
            total_seats: Number(newEvent.total_seats)
          })
        }
      );

      const data = await response.json();

      if (!response.ok) throw new Error(data.message);

      setMessage(
        isEditing
          ? "Event updated successfully!"
          : "Event created successfully!"
      );

      cancelEditing();
      loadEvents();
    } catch (error) {
      setMessage(error.message || "Unable to save event");
    }
  }

  function startEditing(event) {
    setEditingEventId(event.id);

    setNewEvent({
      event_code: event.event_code,
      name: event.name,
      venue: event.venue,
      category: event.category,
      event_date: event.event_date,
      price: String(event.price),
      total_seats: String(event.total_seats)
    });

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
  }

  function cancelEditing() {
    setEditingEventId(null);
    setNewEvent({ ...emptyEvent });
  }

  async function deleteEvent(eventId) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this event?"
    );

    if (!confirmed) return;

    try {
      const response = await fetch(`${API}/events/${eventId}`, {
        method: "DELETE",
        headers
      });

      const data = await response.json();

      if (!response.ok) throw new Error(data.message);

      if (editingEventId === eventId) {
        cancelEditing();
      }

      setMessage("Event deleted successfully!");
      loadEvents();
    } catch (error) {
      setMessage(error.message || "Unable to delete event");
    }
  }

  return (
    <div className="app">
      <header className="navbar">
        <a className="logo" href="#" onClick={() => setPage("events")}>
          <span>✦</span> Eventify
        </a>

        <nav>
          <button onClick={() => setPage("events")}>
            Explore Events
          </button>

          {token && (
            <button onClick={() => setPage("bookings")}>
              My Bookings
            </button>
          )}

          {user?.role === "admin" && (
            <button onClick={() => setPage("admin")}>
              Admin
            </button>
          )}
        </nav>

        {token ? (
          <div className="profile">
            <span>Hi, {user?.name}</span>
            <button className="outline-btn" onClick={logout}>
              Logout
            </button>
          </div>
        ) : (
          <button
            className="primary-btn"
            onClick={() => setPage("login")}
          >
            Sign In
          </button>
        )}
      </header>

      {message && (
        <div className="message">
          {message}
          <button onClick={() => setMessage("")}>×</button>
        </div>
      )}

      {page === "events" && (
        <>
          <section className="hero">
            <div className="hero-content">
              <p className="eyebrow">MAKE EVERY MOMENT COUNT</p>
              <h1>
                Discover events.
                <br />
                <span>Collect memories.</span>
              </h1>
              <p>
                Find exciting events, book your tickets and experience
                unforgettable moments.
              </p>

              <button
                className="primary-btn hero-btn"
                onClick={() =>
                  document.getElementById("events-section").scrollIntoView({
                    behavior: "smooth"
                  })
                }
              >
                Explore Events →
              </button>
            </div>

            <div className="hero-art">🎟️</div>
          </section>

          <main className="content" id="events-section">
            <div className="section-heading">
              <div>
                <p className="eyebrow">FIND YOUR NEXT EXPERIENCE</p>
                <h2>Upcoming Events</h2>
              </div>

              <input
                className="search"
                placeholder="Search events..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div className="event-grid">
              {events.map((event) => (
                <article className="event-card" key={event.id}>
                  <div className="event-image">
                    <span>🎉</span>
                    <small>{event.category}</small>
                  </div>

                  <div className="event-details">
                    <p className="event-date">📅 {event.event_date}</p>
                    <h3>{event.name}</h3>
                    <p className="venue">📍 {event.venue}</p>

                    <div className="event-bottom">
                      <div>
                        <strong>₹{event.price}</strong>
                        <small>{event.available_seats} seats left</small>
                      </div>

                      {token ? (
                        <div className="book-controls">
                          <input
                            type="number"
                            min="1"
                            max={event.available_seats}
                            value={bookingTickets[event.id] || 1}
                            onChange={(e) =>
                              setBookingTickets({
                                ...bookingTickets,
                                [event.id]: e.target.value
                              })
                            }
                          />

                          <button
                            className="primary-btn"
                            disabled={event.available_seats < 1}
                            onClick={() => bookEvent(event.id)}
                          >
                            Book
                          </button>
                        </div>
                      ) : (
                        <button
                          className="primary-btn"
                          onClick={() => setPage("login")}
                        >
                          Book Now
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>

            {events.length === 0 && (
              <p className="empty">
                No events found. Try another search.
              </p>
            )}
          </main>
        </>
      )}

      {page === "login" && (
        <section className="auth-section">
          <form className="auth-card" onSubmit={handleAuth}>
            <p className="eyebrow">WELCOME TO EVENTIFY</p>
            <h2>{isLogin ? "Welcome Back!" : "Create Account"}</h2>
            <p>
              {isLogin
                ? "Login to discover and book amazing events."
                : "Register to start booking your favourite events."}
            </p>

            {!isLogin && (
              <input
                required
                placeholder="Full Name"
                value={form.name}
                onChange={(e) =>
                  setForm({ ...form, name: e.target.value })
                }
              />
            )}

            <input
              required
              type="email"
              placeholder="Email Address"
              value={form.email}
              onChange={(e) =>
                setForm({ ...form, email: e.target.value })
              }
            />

            <input
              required
              type="password"
              minLength="8"
              placeholder="Password (minimum 8 characters)"
              value={form.password}
              onChange={(e) =>
                setForm({ ...form, password: e.target.value })
              }
            />

            <button className="primary-btn full-btn" disabled={loading}>
              {loading ? "Please wait..." : isLogin ? "Login" : "Register"}
            </button>

            <p className="switch-auth">
              {isLogin ? "New here?" : "Already have an account?"}
              <button
                type="button"
                onClick={() => {
                  setIsLogin(!isLogin);
                  setMessage("");
                }}
              >
                {isLogin ? " Create account" : " Login"}
              </button>
            </p>
          </form>
        </section>
      )}

      {page === "bookings" && (
        <main className="content page-content">
          <p className="eyebrow">YOUR EXPERIENCES</p>
          <h2>My Bookings</h2>

          {bookings.length === 0 && (
            <p className="empty">
              You haven't booked any events yet.
            </p>
          )}

          <div className="booking-list">
            {bookings.map((booking) => (
              <article className="booking-card" key={booking.id}>
                <div>
                  <h3>{booking.event_name}</h3>
                  <p>📍 {booking.venue}</p>
                  <p>📅 {booking.event_date}</p>
                  <p>Tickets: {booking.tickets}</p>
                  <strong>₹{booking.total_price}</strong>
                </div>

                <div>
                  <span className={`status ${booking.status}`}>
                    {booking.status}
                  </span>

                  {booking.status === "confirmed" && (
                    <button
                      className="cancel-btn"
                      onClick={() => cancelBooking(booking.id)}
                    >
                      Cancel Booking
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        </main>
      )}

      {page === "admin" && user?.role === "admin" && (
        <main className="content page-content">
          <p className="eyebrow">ADMIN DASHBOARD</p>

          <h2>
            {editingEventId ? "Update Event" : "Create New Event"}
          </h2>

          <form className="event-form" onSubmit={saveEvent}>
            {Object.keys(newEvent).map((field) => (
              <input
                key={field}
                required
                type={
                  field === "event_date"
                    ? "date"
                    : ["price", "total_seats"].includes(field)
                      ? "number"
                      : "text"
                }
                min={
                  ["price", "total_seats"].includes(field) ? "0" : undefined
                }
                placeholder={field.replaceAll("_", " ").toUpperCase()}
                value={newEvent[field]}
                onChange={(e) =>
                  setNewEvent({
                    ...newEvent,
                    [field]: e.target.value
                  })
                }
              />
            ))}

            <button className="primary-btn full-btn">
              {editingEventId ? "Update Event" : "Create Event"}
            </button>

            {editingEventId && (
              <button
                type="button"
                className="outline-btn"
                onClick={cancelEditing}
              >
                Cancel Edit
              </button>
            )}
          </form>

          <div className="admin-events">
            <h2>Manage Events</h2>

            {events.length === 0 && (
              <p className="empty">No events available.</p>
            )}

            <div className="booking-list">
              {events.map((event) => (
                <article className="booking-card" key={event.id}>
                  <div>
                    <h3>{event.name}</h3>
                    <p>Event Code: {event.event_code}</p>
                    <p>Category: {event.category}</p>
                    <p>Venue: {event.venue}</p>
                    <p>Date: {event.event_date}</p>
                    <p>Price: ₹{event.price}</p>
                    <p>
                      Seats: {event.available_seats} available /{" "}
                      {event.total_seats} total
                    </p>
                  </div>

                  <div className="admin-actions">
                    <button
                      className="primary-btn"
                      onClick={() => startEditing(event)}
                    >
                      Edit
                    </button>

                    <button
                      className="cancel-btn"
                      onClick={() => deleteEvent(event.id)}
                    >
                      Delete
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </main>
      )}

      <footer>
        <a className="logo" href="#">✦ Eventify</a>
        <p>Discover events. Collect memories.</p>
        <small>© 2026 Eventify. All rights reserved.</small>
      </footer>
    </div>
  );
}

export default App;
