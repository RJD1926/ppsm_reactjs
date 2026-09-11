const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const clientRoutes = require('./routes/clientRoutes');
const guardRoutes = require('./routes/guardRoutes');
const gateRoutes = require('./routes/gateRoutes');
const passRoutes = require('./routes/passRoutes');
const passVerificationRoutes = require('./routes/passVerificationRoutes');
const reportRoutes = require('./routes/reportRoutes');
const { authRateLimiter, verificationRateLimiter } = require('./middleware/rateLimitMiddleware');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');

// Load environment variables
dotenv.config();

// Startup validation for required production environment variables
if (process.env.NODE_ENV === 'production') {
  const missingVars = [];
  if (!process.env.MONGO_URI || process.env.MONGO_URI.includes('your_') || process.env.MONGO_URI.includes('localhost')) {
    missingVars.push('MONGO_URI (must be a valid production MongoDB URI)');
  }
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET === 'your_jwt_secret_key_here' || process.env.JWT_SECRET.length < 16) {
    missingVars.push('JWT_SECRET (must be a strong secret of at least 16 characters in production)');
  }

  if (missingVars.length > 0) {
    console.error('FATAL STARTUP ERROR: Missing or insecure production environment configuration:');
    missingVars.forEach((v) => console.error(`  - ${v}`));
    process.exit(1);
  }
}

const app = express();
const PORT = process.env.PORT || 5000;

// Connect to MongoDB
connectDB();

// Express Security Hardening: Disable X-Powered-By header
app.disable('x-powered-by');

// Security Headers Middleware
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  if (process.env.NODE_ENV === 'production') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
});

// CORS Configuration
const allowedOrigins = (process.env.CLIENT_URL || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const corsOptions = {
  origin: function (origin, callback) {
    if (!origin) return callback(null, true);
    if (allowedOrigins.length === 0 || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    if (process.env.NODE_ENV === 'production') {
      return callback(new Error('CORS blocked: Origin not authorized by security policy'));
    }
    return callback(null, true); // Permissive in local dev while passing headers
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
};

app.use(cors(corsOptions));

// Body parser with payload size protection
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Health Check Endpoint (Operational metrics without secret leakage)
app.get('/api/health', (req, res) => {
  const dbState = mongoose.connection.readyState;
  const dbStatusMap = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting'
  };

  const isHealthy = dbState === 1;

  res.status(isHealthy ? 200 : 503).json({
    success: isHealthy,
    status: isHealthy ? 'healthy' : 'degraded',
    process: 'up',
    uptime: Math.floor(process.uptime()),
    database: dbStatusMap[dbState] || 'unknown',
    environment: process.env.NODE_ENV || 'development',
    timestamp: new Date().toISOString()
  });
});

// Primary REST API Routes with Rate Limiting on sensitive endpoints
app.use('/api/auth/login', authRateLimiter);
app.use('/api/auth/register', authRateLimiter);
app.use('/api/auth', authRoutes);
app.use('/api/clients', clientRoutes);
app.use('/api/guards', guardRoutes);
app.use('/api/gates', gateRoutes);
app.use('/api/passes', passRoutes);
app.use('/api/pass-verifications/verify', verificationRateLimiter);
app.use('/api/pass-verifications', passVerificationRoutes);
app.use('/api/reports', reportRoutes);

// Centralized error handling
app.use(notFound);
app.use(errorHandler);

// Server startup & Graceful Shutdown management
let server;

if (process.env.NODE_ENV !== 'test') {
  server = app.listen(PORT, () => {
    console.log(`PPMS Express Server running on port ${PORT}`);
  });

  const handleGracefulShutdown = (signal) => {
    console.log(`\nReceived ${signal}. Gracefully shutting down PPMS server...`);
    if (server) {
      server.close(() => {
        console.log('HTTP server closed.');
        mongoose.connection.close(false).then(() => {
          console.log('MongoDB connection closed cleanly.');
          process.exit(0);
        });
      });
    } else {
      process.exit(0);
    }
  };

  process.on('SIGTERM', () => handleGracefulShutdown('SIGTERM'));
  process.on('SIGINT', () => handleGracefulShutdown('SIGINT'));
}

module.exports = app;
