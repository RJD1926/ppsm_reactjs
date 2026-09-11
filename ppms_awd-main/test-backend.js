process.env.NODE_ENV = 'test';
const mongoose = require('mongoose');
const http = require('http');
const dotenv = require('dotenv');
const jwt = require('jsonwebtoken');

dotenv.config({ path: __dirname + '/.env' });

const app = require('./server');
const User = require('./models/User');

const PORT = 5001;
let server;

function makeRequest({ method, path, headers = {}, body = null }) {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : null;
    const reqHeaders = {
      'Content-Type': 'application/json',
      ...headers
    };
    if (payload) {
      reqHeaders['Content-Length'] = Buffer.byteLength(payload);
    }

    const req = http.request(
      {
        hostname: '127.0.0.1',
        port: PORT,
        path,
        method,
        headers: reqHeaders
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => {
          try {
            const parsed = data ? JSON.parse(data) : {};
            resolve({ status: res.statusCode, headers: res.headers, body: parsed, raw: data });
          } catch (e) {
            resolve({ status: res.statusCode, headers: res.headers, raw: data });
          }
        });
      }
    );

    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

async function runTests() {
  console.log('--- STARTING BACKEND FOUNDATION TESTS ---');
  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`[PASS] ${message}`);
      passed++;
    } else {
      console.error(`[FAIL] ${message}`);
      failed++;
    }
  }

  server = app.listen(PORT, async () => {
    try {
      console.log(`Test server listening on port ${PORT}`);

      // Clean up previous test users
      await User.deleteMany({ email: { $regex: /@test-ppms\.com$/ } });

      // 1. GET /api/health
      const healthRes = await makeRequest({ method: 'GET', path: '/api/health' });
      assert(healthRes.status === 200 && healthRes.body.success === true, '1. GET /api/health returns 200 and success: true');

      // 2. Public Visitor Registration
      const regRes = await makeRequest({
        method: 'POST',
        path: '/api/auth/register',
        body: {
          name: 'Jane Doe',
          email: 'jane.doe@test-ppms.com',
          password: 'Password@123',
          phone: '9876543210',
          role: 'visitor'
        }
      });
      assert(regRes.status === 201 && regRes.body.success === true && regRes.body.data.token, '2. Visitor registration succeeds with 201 and returns token');
      assert(!regRes.body.data.user.passwordHash && !regRes.body.data.user.password, '3. Registration response does NOT expose passwordHash');

      const visitorToken = regRes.body.data.token;

      // 4. Duplicate Email Registration Rejection
      const dupRes = await makeRequest({
        method: 'POST',
        path: '/api/auth/register',
        body: {
          name: 'Jane Duplicate',
          email: 'jane.doe@test-ppms.com',
          password: 'Password@123'
        }
      });
      assert(dupRes.status === 409 && dupRes.body.success === false, '4. Duplicate email registration rejected with 409 Conflict');

      // 5. Admin Public Registration Rejection
      const adminRegRes = await makeRequest({
        method: 'POST',
        path: '/api/auth/register',
        body: {
          name: 'Attacker Admin',
          email: 'hacker@test-ppms.com',
          password: 'Password@123',
          role: 'admin'
        }
      });
      assert(adminRegRes.status === 403 && adminRegRes.body.success === false, '5. Public admin registration rejected with 403 Forbidden');

      // 6. Password Hashing Verification in MongoDB
      const dbUser = await User.findOne({ email: 'jane.doe@test-ppms.com' }).select('+passwordHash');
      assert(
        dbUser && dbUser.passwordHash && dbUser.passwordHash.startsWith('$2') && dbUser.passwordHash !== 'Password@123',
        '6. Password is properly hashed with bcrypt in MongoDB'
      );

      // 7. Login with Correct Credentials
      const loginRes = await makeRequest({
        method: 'POST',
        path: '/api/auth/login',
        body: {
          email: 'jane.doe@test-ppms.com',
          password: 'Password@123'
        }
      });
      assert(loginRes.status === 200 && loginRes.body.success === true && loginRes.body.data.token, '7. Login with correct credentials succeeds with 200 and token');
      assert(!loginRes.body.data.user.passwordHash, '8. Login response does NOT expose passwordHash');

      // 8. Login with Wrong Password
      const wrongPassRes = await makeRequest({
        method: 'POST',
        path: '/api/auth/login',
        body: {
          email: 'jane.doe@test-ppms.com',
          password: 'WrongPassword'
        }
      });
      assert(wrongPassRes.status === 401 && wrongPassRes.body.success === false, '9. Login with incorrect password fails with 401 Unauthorized');

      // 9. Login with Non-Existent Email
      const notFoundUserRes = await makeRequest({
        method: 'POST',
        path: '/api/auth/login',
        body: {
          email: 'unknown@test-ppms.com',
          password: 'Password@123'
        }
      });
      assert(notFoundUserRes.status === 401 && notFoundUserRes.body.success === false, '10. Login with unknown email fails with 401 Unauthorized');

      // 10. GET /api/auth/me without Token
      const noTokenRes = await makeRequest({ method: 'GET', path: '/api/auth/me' });
      assert(noTokenRes.status === 401 && noTokenRes.body.success === false, '11. GET /api/auth/me without token returns 401 Unauthorized');

      // 11. GET /api/auth/me with Valid Token
      const authMeRes = await makeRequest({
        method: 'GET',
        path: '/api/auth/me',
        headers: { Authorization: `Bearer ${visitorToken}` }
      });
      assert(
        authMeRes.status === 200 &&
          authMeRes.body.success === true &&
          authMeRes.body.data.user.email === 'jane.doe@test-ppms.com',
        '12. GET /api/auth/me with valid Bearer token returns 200 and user profile'
      );
      assert(!authMeRes.body.data.user.passwordHash, '13. GET /api/auth/me response does NOT expose passwordHash');

      // 12. GET /api/auth/me with Invalid Token
      const invalidTokenRes = await makeRequest({
        method: 'GET',
        path: '/api/auth/me',
        headers: { Authorization: 'Bearer invalid.token.payload' }
      });
      assert(invalidTokenRes.status === 401 && invalidTokenRes.body.success === false, '14. GET /api/auth/me with invalid token returns 401');

      // 13. GET /api/auth/me with Expired Token
      const secret = process.env.JWT_SECRET || 'ppms_secure_jwt_token_secret_key_2026';
      const expiredToken = jwt.sign({ userId: dbUser._id, role: 'visitor' }, secret, { expiresIn: '1ms' });
      await new Promise((r) => setTimeout(r, 50));

      const expiredRes = await makeRequest({
        method: 'GET',
        path: '/api/auth/me',
        headers: { Authorization: `Bearer ${expiredToken}` }
      });
      assert(expiredRes.status === 401 && expiredRes.body.message.includes('expired'), '15. GET /api/auth/me with expired token returns 401 and expiration message');

      // 14. Legacy Route Compatibility: POST /register and POST /login
      const legacyRegRes = await makeRequest({
        method: 'POST',
        path: '/register',
        body: {
          visitorProfile: 'Legacy Visitor',
          email: 'legacy.visitor@test-ppms.com',
          password: 'Password@123',
          mobileNumber: '9988776655'
        }
      });
      assert(legacyRegRes.status === 201 && legacyRegRes.body.success === true, '16. Legacy POST /register route works seamlessly with new backend');

      const legacyLoginRes = await makeRequest({
        method: 'POST',
        path: '/login',
        body: {
          email: 'legacy.visitor@test-ppms.com',
          password: 'Password@123'
        }
      });
      assert(legacyLoginRes.status === 200 && legacyLoginRes.body.success === true, '17. Legacy POST /login route verifies credentials against MongoDB');

      // 15. 404 Route Not Found
      const notFoundRes = await makeRequest({ method: 'GET', path: '/api/nonexistent' });
      assert(notFoundRes.status === 404 && notFoundRes.body.success === false, '18. Unmatched API route returns 404 Not Found JSON');

      // Clean up test data
      await User.deleteMany({ email: { $regex: /@test-ppms\.com$/ } });

      console.log(`\n--- TEST RESULTS: ${passed} PASSED, ${failed} FAILED ---`);
      server.close(() => {
        mongoose.connection.close().then(() => {
          process.exit(failed === 0 ? 0 : 1);
        });
      });
    } catch (err) {
      console.error('Test execution error:', err);
      if (server) server.close();
      await mongoose.connection.close();
      process.exit(1);
    }
  });
}

runTests();
