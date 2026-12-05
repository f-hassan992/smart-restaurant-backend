// Entry point: creates the Express app and starts the server.
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { pool } from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import menuRoutes from './routes/menuRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import reservationRoutes from './routes/reservationRoutes.js';
import eventRoutes from './routes/eventRoutes.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';
import dashboardRoutes from './routes/dashboardRoutes.js';

const app = express();

app.use(cors());          // allow the React app to call this API
app.use(express.json());  // read JSON bodies from requests

// First route, to check the server works.
app.get('/api/health', (req, res) => {
  res.json({ message: 'Smart Restaurant API is running' });
});

// Feature routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/menu', menuRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/reservations', reservationRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/dashboard', dashboardRoutes);

// Check the database connection when the server starts.
pool
  .getConnection()
  .then((connection) => {
    console.log('MySQL connected');
    connection.release();
  })
  .catch((error) => {
    console.error('MySQL connection failed:', error.message);
  });

// These two must stay LAST, after all the routes.
app.use(notFound);      // unknown routes -> 404
app.use(errorHandler);  // all errors -> clear JSON

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});