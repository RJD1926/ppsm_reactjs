const express = require('express');
const cors = require('cors');
const path = require('path');
const dotenv = require('dotenv');
const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');
const { login, register } = require('./controllers/authController');

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Connect to MongoDB
connectDB();

// CORS Configuration
const allowedOrigins = (process.env.CLIENT_URL || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const corsOptions = {
  origin: function (origin, callback) {
    // Allow requests with no origin (e.g., mobile apps, Postman, curl) or if origin is in allowed list
    if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(null, true); // Permissive in local development
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
};

app.use(cors(corsOptions));

// Body parser
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health Check Endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'PPMS API is running',
    timestamp: new Date().toISOString()
  });
});

// Primary REST API Routes
app.use('/api/auth', authRoutes);

// Legacy Compatibility Routes (routes to the same real auth controllers)
app.post('/login', login);
app.post('/register', register);

// Static frontend serving for compiled React builds (optional production support)
const clientBuildDir = path.join(__dirname, 'build');
app.use(express.static(clientBuildDir));

app.get(['/', '/about', '/login', '/register', '/dashboard'], (req, res) => {
  const indexPath = path.join(clientBuildDir, 'index.html');
  res.sendFile(indexPath, (err) => {
    if (err) {
      res.status(200).send(`
        <!DOCTYPE html>
        <html>
        <head>
          <title>PORTPASS Backend API</title>
          <style>
            body { font-family: sans-serif; background: #0b132b; color: white; text-align: center; padding: 50px; }
            h1 { color: #00a8cc; }
            code { background: #1c2541; padding: 4px 8px; border-radius: 4px; }
            a { color: #00a8cc; }
          </style>
        </head>
        <body>
          <h1>PORTPASS Express Backend API is Running</h1>
          <p>Server listening on port <b>${PORT}</b>.</p>
          <p>Health Check: <a href="/api/health">/api/health</a></p>
          <p>Auth Endpoints: <code>/api/auth/register</code>, <code>/api/auth/login</code>, <code>/api/auth/me</code></p>
        </body>
        </html>
      `);
    }
  });
});

// Centralized error handling
app.use(notFound);
app.use(errorHandler);

// Start server
if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log(`PPMS Express Server running on port ${PORT}`);
  });
}

module.exports = app;
