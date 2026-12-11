# Test Report – Event Ticket Booking System

## 1. Testing Overview

The backend was tested using Jest and Supertest to verify API functionality, authentication, authorization, event management, and ticket booking operations.

## 2. Testing Frameworks

- Jest – JavaScript testing framework.
- Supertest – HTTP API testing.

## 3. Test Execution

Command:

```bash
npx jest --runInBand
```

## 4. Test Results

| Metric | Result |
|---|---:|
| Test Suites Passed | 4 |
| Test Suites Failed | 0 |
| Total Tests | 25 |
| Tests Passed | 25 |
| Tests Failed | 0 |

**Overall Result: PASS**

## 5. Test Coverage by Module

### Authentication
- User registration.
- Duplicate email validation.
- Login with valid credentials.
- Login with invalid credentials.
- Password validation.
- Authentication response.

### Event Management
- List events.
- Admin-only event creation.
- Duplicate event code validation.
- Admin event update.
- Prevent reducing seats below booked seats.
- Admin event deletion.
- Prevent deletion when bookings exist.

### Ticket Booking
- Successful ticket booking.
- Reject unauthenticated booking.
- Validate ticket quantity.
- Check available seats.
- View personal bookings.
- Cancel booking.
- Reject cancellation of another user's booking.
- Prevent repeated cancellation.

### Server
- Verify API health endpoint.

## 6. Conclusion

All 25 backend automated tests passed successfully across 4 test suites.

The test results confirm that the tested authentication, event management, and ticket booking API operations work as expected for the covered scenarios.