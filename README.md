# Smart Restaurant Management System: Backend API

REST API for the Smart Restaurant app (SODV2201 Final Project, Assignment 2).
Built with **Node.js, Express 5 and MySQL**.

## Features

- Register / login with **JWT** authentication and bcrypt-hashed passwords
- Role-based access: `customer` and `admin`
- Menu management (CRUD, filters by category, dietary tag, price, availability)
- Orders (price calculated on the server, owner/admin access, status updates)
- Table reservations with **automatic table assignment and double-booking prevention**
- Special event bookings
- Admin dashboard (users, orders, revenue, popular dishes, bookings)
- Consistent JSON responses and central error handling

## Setup

1. Install Node.js 18+ and MySQL 8.
2. `npm install`
3. Copy `.env.example` to `.env` and fill in your MySQL password and a JWT secret.
4. Create the database and tables by running `database/schema.sql` in MySQL Workbench.
5. Create the admin account: `node scripts/createAdmin.js`
   (default: `admin@restaurant.com` / `admin123`, change it after the first login)
6. Start the server: `npm run dev` (or `npm start`). It runs on `http://localhost:5000`.

## Project structure

```
config/        database connection pool
controllers/   request handling
database/      schema.sql (tables + seed data)
middleware/    auth (protect, adminOnly) and error handling
models/        SQL queries
routes/        endpoint definitions
scripts/       createAdmin.js
utils/         validators and AppError
server.js      app entry point
```

## Authentication

Send the token with every protected request:
`Authorization: Bearer <token>`

## Endpoints

| Area         | Method and path                                                                              | Access            |
| ------------ | -------------------------------------------------------------------------------------------- | ----------------- |
| Auth         | `POST /api/auth/register`, `POST /api/auth/login`                                            | public            |
| Auth         | `GET /api/auth/me`, `GET /api/auth/session`, `POST /api/auth/logout`                         | logged in         |
| Users        | `PUT /api/users/profile`                                                                     | logged in         |
| Users        | `GET/POST /api/users`, `GET/PUT/DELETE /api/users/:id`                                       | admin             |
| Menu         | `GET /api/menu`, `GET /api/menu/:id`                                                         | public            |
| Menu         | `POST /api/menu`, `PUT/DELETE /api/menu/:id`, `PATCH /api/menu/:id/availability`             | admin             |
| Orders       | `POST /api/orders`, `GET /api/orders/my`, `GET /api/orders/:id`, `PUT /api/orders/:id/items` | logged in (owner) |
| Orders       | `GET /api/orders`, `PUT /api/orders/:id/status`                                              | admin             |
| Reservations | `POST /api/reservations`, `GET /my`, `GET /:id`, `PUT /:id`, `DELETE /:id`                   | logged in (owner) |
| Reservations | `GET /api/reservations`, `PUT /:id/status`                                                   | admin             |
| Events       | same pattern as reservations at `/api/events`                                                | logged in / admin |
| Dashboard    | `GET /api/dashboard`                                                                         | admin             |

## Status codes

`200` OK, `201` created, `400` invalid data, `401` not logged in / bad token,
`403` not allowed, `404` not found, `409` conflict (duplicate email, table already booked),
`500` server error.

## Security

- Passwords hashed with bcrypt, never returned by the API
- JWT with 7-day expiry; secrets stored in `.env` (not committed)
- Parameterized SQL queries (protection against SQL injection)
- Server-side validation and server-side price calculation
- Transactions with row locking for orders and reservations

## Tools

Tested manually with Thunder Client; database inspected with MySQL Workbench.
