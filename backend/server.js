const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const connectDB = require('./config/db');

// Load environment variables
dotenv.config();

const app = express();

// CORS configuration
const allowedOrigins = process.env.CLIENT_URL
  ? process.env.CLIENT_URL.split(',').map((origin) => origin.trim())
  : ['http://localhost:3000', 'http://localhost:5173', 'http://localhost:5174'];

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (like mobile apps, curl, or Postman)
      if (!origin || allowedOrigins.includes(origin) || allowedOrigins.includes('*')) {
        return callback(null, true);
      }
      // In development, allow other local ports for convenience
      if (process.env.NODE_ENV !== 'production') {
        return callback(null, true);
      }
      return callback(new Error(`Origin ${origin} not allowed by CORS`));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
  })
);

// Body parser middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Rate limiters
const { authRateLimiter, verificationRateLimiter } = require('./middleware/rateLimitMiddleware');

// Route imports
const authRoutes = require('./routes/authRoutes');
const clientRoutes = require('./routes/clientRoutes');
const guardRoutes = require('./routes/guardRoutes');
const gateRoutes = require('./routes/gateRoutes');
const passRoutes = require('./routes/passRoutes');
const passVerificationRoutes = require('./routes/passVerificationRoutes');
const reportRoutes = require('./routes/reportRoutes');

// Health check / root endpoint
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'Port Pass Management System (PPMS) API is running',
    version: '1.0.0',
    timestamp: new Date().toISOString()
  });
});

app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    uptime: process.uptime(),
    timestamp: new Date().toISOString()
  });
});

// Mount API routes
app.use('/api/auth', authRateLimiter, authRoutes);
app.use('/api/clients', clientRoutes);
app.use('/api/guards', guardRoutes);
app.use('/api/gates', gateRoutes);
app.use('/api/passes', passRoutes);
app.use('/api/pass-verifications', verificationRateLimiter, passVerificationRoutes);
app.use('/api/reports', reportRoutes);

// Error handling middleware
const { notFound, errorHandler } = require('./middleware/errorMiddleware');
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

// Start server when run directly
if (require.main === module) {
  // Connect to MongoDB
  connectDB().then(() => {
    const seedDefaults = require('./utils/seedData');
    seedDefaults();
  }).catch((err) => {
    console.error('Failed to initialize database defaults:', err.message);
  });

  const server = app.listen(PORT, () => {
    console.log(`PPMS Backend Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
  });

  // Handle uncaught exceptions and unhandled rejections
  process.on('uncaughtException', (err) => {
    console.error('Uncaught Exception Error:', err);
  });

  process.on('unhandledRejection', (err) => {
    console.error('Unhandled Rejection Error:', err);
  });

  process.on('exit', (code) => {
    console.log(`PPMS Backend process exited with code: ${code}`);
  });
}

module.exports = app;
