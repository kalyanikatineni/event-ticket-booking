# Event Ticket Booking System
![Backend Tests](https://github.com/kalyanikatineni/event-ticket-booking/actions/workflows/backend-tests.yml/badge.svg)
A full-stack web application that allows users to explore events, book tickets, manage bookings, and cancel reservations. Administrators can create, update, and delete events.

## Tech Stack

### Frontend
- React
- Vite
- HTML
- CSS
- JavaScript

### Backend
- Node.js
- Express.js
- SQLite
- JWT Authentication
- bcryptjs

### Testing
- Jest
- Supertest

## Features

### User Features
- User registration and login.
- Secure password hashing.
- JWT-based authentication.
- Browse and search events.
- Book event tickets.
- View personal bookings.
- Cancel bookings.
- Available seats are restored after cancellation.

### Admin Features
- Admin-only access.
- Create events.
- Update events.
- Delete events.
- Manage event details and seat availability.

## Project Structure

```text
event-ticket-booking/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   └── services/
│   ├── tests/
│   ├── createAdmin.js
│   ├── server.js
│   ├── index.js
│   └── package.json
├── frontend/
│   ├── src/
│   └── package.json
├── docs/
│   └── TEST_REPORT.md
├── .gitignore
└── README.md
```

## Installation and Setup

### Prerequisites
- Node.js
- npm
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/kalyanikatineni/event-ticket-booking.git
cd event-ticket-booking
```

### 2. Setup Backend

```bash
cd backend
npm install
```

Create a `.env` file inside the backend folder with the following configuration:

```env
JWT_SECRET=replace-with-a-long-random-secret
ADMIN_NAME=Admin User
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=choose-a-strong-password
```

Replace the example JWT secret and admin password with your own secure values. Never commit the `.env` file to GitHub.

### 3. Initialize the Database

From the backend folder, run:

```bash
node src/config/initDatabase.js
```

### 4. Create the Admin Account

From the backend folder, run:

```bash
node createAdmin.js
```

The admin account will be created using the credentials configured in the `.env` file.

### 5. Start the Backend

```bash
node index.js
```

Backend runs at:

`http://localhost:5000`

### 6. Setup Frontend

Open another terminal from the project root:

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at:

`http://localhost:5173`

## Running Tests

From the backend folder, run:

```bash
npx jest --runInBand
```

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Register a user |
| POST | `/api/auth/login` | Login |
| GET | `/api/events` | List and search events |
| POST | `/api/events` | Create an event (Admin) |
| PUT | `/api/events/:id` | Update an event (Admin) |
| DELETE | `/api/events/:id` | Delete an event (Admin) |
| POST | `/api/bookings` | Book tickets |
| GET | `/api/bookings/my` | View own bookings |
| DELETE | `/api/bookings/:bookingId` | Cancel a booking |

## Test Results

Backend automated tests:

- Test Suites: 4 passed
- Tests: 25 passed
- Snapshots: 0

For more details, see [Test Report](docs/TEST_REPORT.md).

## My AI Usage

AI tools were used as development assistants during this project.

They helped with:
- Understanding requirements and breaking them into tasks.
- Discussing test cases and TDD implementation.
- Debugging errors.
- Reviewing implementation and improving code structure.
- Preparing project documentation.

All generated suggestions were reviewed, tested, and adapted during development. The developer remains responsible for the final implementation.

## Future Improvements

- Add payment gateway integration.
- Add email booking confirmations.
- Add event filtering and pagination.
- Improve deployment and production security.

## Author

Developed as a full-stack Event Ticket Booking System project.