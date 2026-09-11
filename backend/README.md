# Port Pass Management System (PPMS) — Dedicated Backend

This directory contains the standalone Node.js, Express.js, and MongoDB/Mongoose REST API backend for the Port Pass Management System (PPMS).

---

## 📁 Project Architecture

```text
backend/
├── config/
│   └── db.js                 # Mongoose connection with error handling & environment config
├── controllers/
│   └── authController.js     # Controller handlers for register, login, and getMe
├── middleware/
│   ├── authMiddleware.js     # JWT Bearer token protection & role authorization
│   └── errorMiddleware.js    # Centralized JSON error handling & 404 handler
├── models/
│   ├── User.js               # Core authentication user schema with bcrypt hashing
│   ├── Client.js             # Visitor & client corporate profile schema
│   ├── Guard.js              # Security guard roster & station assignments
│   ├── Gate.js               # Port checkpoint gates (A, B, C, D)
│   ├── Pass.js               # Digital gate passes & permit lifecycle tracking
│   ├── PassVerification.js   # Gate checkpoint verification & check-in/out audit log
│   └── index.js              # Central model index export
├── routes/
│   └── authRoutes.js         # /api/auth routing
├── services/
│   └── authService.js        # Business logic for registration, auth, and profile lookup
├── utils/
│   └── generateToken.js      # JWT signing utility
├── test-backend.js           # Automated backend foundation test suite
├── test-models.js            # Automated Mongoose data model test suite
├── .env.example              # Environment variables template
├── .env                      # Local runtime environment file
├── .gitignore
├── package.json
└── server.js                 # Express server entry point
```

---

## 🚀 Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment
Ensure `.env` exists with valid configuration:
```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/ppms
JWT_SECRET=your_jwt_secret_key_here
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:3000,http://localhost:5173,http://localhost:5174
```

### 3. Run Backend Server
```bash
npm start
```

### 4. Run Automated Test Suites
```bash
npm test
```
Or run individually:
```bash
node test-backend.js
node test-models.js
```
