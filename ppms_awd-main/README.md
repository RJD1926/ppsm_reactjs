# PORTPASS – Port Pass Management System (PPMS Backend & Portal)

A unified Port Pass Management System (PPMS) built with **Node.js, Express.js, MongoDB (Mongoose), and JWT authentication**.

---

## 🚀 Architecture Overview

```text
backend/ (ppms_awd-main/)
├── config/
│   └── db.js                 # Mongoose connection with error handling
├── controllers/
│   └── authController.js     # Request/response handlers for Auth & Profile
├── middleware/
│   ├── authMiddleware.js     # JWT Bearer verification & role authorization
│   └── errorMiddleware.js    # Centralized JSON error handling & 404s
├── models/
│   └── User.js               # Mongoose User schema with bcrypt password hashing
├── routes/
│   └── authRoutes.js         # /api/auth routes
├── services/
│   └── authService.js        # Business logic for registration, login, profile
├── utils/
│   └── generateToken.js      # JWT signing utility
├── .env.example              # Environment variable template
├── package.json
└── server.js                 # Express server entry point
```

---

## 🛠️ Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: MongoDB with Mongoose ODM
- **Authentication**: JSON Web Tokens (`jsonwebtoken`)
- **Password Security**: `bcryptjs` salted hashing
- **Environment Management**: `dotenv`
- **Cross-Origin Handling**: `cors`

---

## 🔐 Authentication & Roles

The backend supports three primary roles:
1. `admin`: Port administrator with system authorization privileges
2. `guard`: Security officers positioned at terminal checkpoints
3. `visitor`: External contractors, drivers, and clients requesting port entry

*Note*: Public registration endpoint `/api/auth/register` creates accounts with role `visitor` only. Admin and guard credentials are managed through authorized workflows.

---

## 📡 API Endpoints

### 1. System Health
- **`GET /api/health`**
  - **Description**: Verifies that the Express API server is alive.
  - **Response**:
    ```json
    {
      "success": true,
      "message": "PPMS API is running",
      "timestamp": "2026-09-09T06:50:00.000Z"
    }
    ```

### 2. User Registration
- **`POST /api/auth/register`**
  - **Description**: Registers a new visitor account with salted bcrypt password hashing.
  - **Request Body**:
    ```json
    {
      "name": "Jane Doe",
      "email": "jane.doe@example.com",
      "password": "Password@123",
      "phone": "9876543210",
      "role": "visitor"
    }
    ```
  - **Response (`201 Created`)**:
    ```json
    {
      "success": true,
      "message": "Registration successful",
      "data": {
        "token": "<JWT_TOKEN>",
        "user": {
          "id": "66de7b89...",
          "name": "Jane Doe",
          "email": "jane.doe@example.com",
          "role": "visitor",
          "phone": "9876543210",
          "status": "active",
          "createdAt": "2026-09-09T06:50:00.000Z"
        }
      }
    }
    ```

### 3. User Login
- **`POST /api/auth/login`**
  - **Description**: Authenticates user against MongoDB and returns a JWT token.
  - **Request Body**:
    ```json
    {
      "email": "jane.doe@example.com",
      "password": "Password@123"
    }
    ```
  - **Response (`200 OK`)**:
    ```json
    {
      "success": true,
      "message": "Login successful",
      "data": {
        "token": "<JWT_TOKEN>",
        "user": {
          "id": "66de7b89...",
          "name": "Jane Doe",
          "email": "jane.doe@example.com",
          "role": "visitor",
          "phone": "9876543210",
          "status": "active",
          "createdAt": "2026-09-09T06:50:00.000Z"
        }
      }
    }
    ```

### 4. Current Authenticated User Profile
- **`GET /api/auth/me`**
  - **Description**: Retrieves profile information for the authenticated user.
  - **Headers**:
    `Authorization: Bearer <JWT_TOKEN>`
  - **Response (`200 OK`)**:
    ```json
    {
      "success": true,
      "data": {
        "user": {
          "id": "66de7b89...",
          "name": "Jane Doe",
          "email": "jane.doe@example.com",
          "role": "visitor",
          "phone": "9876543210",
          "status": "active",
          "createdAt": "2026-09-09T06:50:00.000Z"
        }
      }
    }
    ```

---

## ⚙️ Installation & Setup

### 1. Prerequisites
- **Node.js**: v16+ (tested on v24.x)
- **MongoDB**: Local instance running on port 27017 or MongoDB Atlas connection URI

### 2. Environment Configuration
Create a `.env` file in the root directory based on `.env.example`:
```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/ppms
JWT_SECRET=your_jwt_secret_key_here
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173,http://localhost:3000,http://localhost:5174
```

### 3. Install Dependencies
```bash
npm install
```

### 4. Run the Server
```bash
npm run server
```
Server will start listening on port `5000` (or `PORT` defined in `.env`).

---

## 🧪 Automated Testing

Run the comprehensive backend verification suite:
```bash
node test-backend.js
```
The test suite verifies:
- Health check endpoint
- Public visitor registration
- Duplicate email prevention (409 Conflict)
- Admin escalation rejection on public register (403 Forbidden)
- Bcrypt password hashing verification directly against MongoDB documents
- Login with correct vs incorrect credentials
- Bearer token authentication & route protection on `/api/auth/me`
- Token expiration and invalid token handling
- Non-exposure of password hashes in any API responses
