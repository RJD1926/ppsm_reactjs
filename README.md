# Port Pass Management System (PPMS) — Enterprise Edition

An enterprise-grade, secure, role-based maritime port pass and terminal access management platform.

---

## 🏛️ System Architecture

```text
                                  ┌──────────────────────────────┐
                                  │      MongoDB Database        │
                                  │ (Users, Clients, Guards,     │
                                  │  Gates, Passes, Verifications│
                                  └──────────────▲───────────────┘
                                                 │
                                                 │ Mongoose ODM
                                                 │
                                  ┌──────────────┴───────────────┐
                                  │     Node.js / Express        │
                                  │      REST API Backend        │
                                  │     (Port 5000 / HTTPS)      │
                                  └──────▲───────▲───────▲───────┘
                                         │       │       │
                     REST API (Bearer JWT)       │       │ REST API (Bearer JWT)
                                         │       │       │
                                         │       │ REST API (Bearer JWT)
        ┌────────────────────────────────┘       │       └────────────────────────────────┐
        │                                        │                                        │
┌───────┴──────────────────────┐ ┌───────────────┴──────────────┐ ┌───────────────────────┴──────┐
│       Visitor Portal         │ │         Guard Portal         │ │         Admin Portal         │
│ (ppms_awd-main - Port 3000)  │ │ (port_Guard_portal - Port 5173│ │ (port_Admin_portal - Port 5174│
│  React 18 / React Scripts    │ │       React 18 / Vite        │ │       React 18 / Vite        │
│  - Public Registration       │ │  - Checkpoint Pass Scanner   │ │  - Security KPI Dashboard    │
│  - Pass Application          │ │  - Check-In / Check-Out      │ │  - Pass Approval / Rejection │
│  - Pass Status & Cancel      │ │  - Gate Traffic Auditing     │ │  - Guard & Gate Management   │
└──────────────────────────────┘ └──────────────────────────────┘ └──────────────────────────────┘
```

---

## 🚀 Local Development Setup

### 1. Prerequisites
- **Node.js** (v18+ recommended)
- **MongoDB** (v6+ running locally on `mongodb://127.0.0.1:27017` or MongoDB Atlas URI)
- **npm** (v9+)

### 2. Startup Order

#### Step 1: Start MongoDB
Ensure MongoDB service is active:
```bash
# Windows Service or MongoDB Community Server
net start MongoDB
```

#### Step 2: Start Backend Server
```bash
cd backend
npm install
npm start
```
*Backend runs on:* `http://localhost:5000`  
*Health Check:* `http://localhost:5000/api/health`

#### Step 3: Start Visitor Portal
```bash
cd ppms_awd-main
npm install
npm start
```
*Visitor Portal runs on:* `http://localhost:3000`

#### Step 4: Start Guard Portal
```bash
cd port_Guard_portal_--fornted-reactjs-main
npm install
npm run dev
```
*Guard Portal runs on:* `http://localhost:5173`

#### Step 5: Start Admin Portal
```bash
cd port_Admin_portal_--ReactJs--fornted--main/ppms-admin
npm install
npm run dev
```
*Admin Portal runs on:* `http://localhost:5174`

---

## ⚙️ Environment Configuration

### Backend (`backend/.env`)
```env
NODE_ENV=development
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/ppms
JWT_SECRET=your_jwt_secret_key_here
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:3000,http://localhost:5173,http://localhost:5174
```

### Visitor Frontend (`ppms_awd-main/.env`)
```env
REACT_APP_API_URL=http://localhost:5000
```

### Guard Frontend (`port_Guard_portal_--fornted-reactjs-main/.env`)
```env
VITE_API_URL=http://localhost:5000
```

### Admin Frontend (`port_Admin_portal_--ReactJs--fornted--main/ppms-admin/.env`)
```env
VITE_API_URL=http://localhost:5000
```

---

## 🧪 Automated Testing

To run the complete automated regression and end-to-end audit test suite:

```bash
cd backend
npm test
```

### Test Suites Included:
1. `test-backend.js`: Authentication, Password Hashing & Role Tokens (42 tests)
2. `test-models.js`: Mongoose Schemas, Relations & Unique Constraints (26 tests)
3. `test-clients.js`: Client Directory & Visitor Profile APIs (38 tests)
4. `test-guards-gates.js`: Guard Roster, Gate Linking & Sector Management (44 tests)
5. `test-passes.js`: Pass Application, Search, Pagination & Ownership (48 tests)
6. `test-pass-approval.js`: Admin Approval/Rejection Workflows & Decision Audit (50 tests)
7. `test-pass-verification.js`: Checkpoint Scanning, Atomic Check-In/Out & Audit Trail (62 tests)
8. `test-reports.js`: Real-Time Dashboard KPI Analytics & Traffic Throughput (58 tests)
9. `test-comprehensive-audit.js`: Complete End-to-End Cross-Portal Audit (56 tests)

**Total:** 424 / 424 automated tests passing with 0 failures.

---

## 📦 Production Builds

```bash
# Build Visitor Frontend
cd ppms_awd-main && npm run build

# Build Guard Frontend
cd port_Guard_portal_--fornted-reactjs-main && npm run build

# Build Admin Frontend
cd port_Admin_portal_--ReactJs--fornted--main/ppms-admin && npm run build
```

---

## 🔒 Security Architecture

- **Role-Based Access Control (RBAC)**: Strict `admin`, `guard`, and `visitor` privilege separation enforced on all protected backend endpoints.
- **State Machine Integrity**: Pass lifecycle states (`pending` → `approved` → `active` → `used`) enforced via atomic database transitions (`findOneAndUpdate`).
- **Append-Only Audit Trail**: `PassVerification` records cannot be updated or deleted.
- **Credential Protection**: Bcrypt 10 salt rounds with password hashes excluded in API queries and JSON responses.
- **Transport Security**: Security headers, rate limiting on sensitive routes, and origin-based CORS whitelisting.
