import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { PassProvider } from './context/PassContext';
import Toast from './components/Toast/Toast';
import ProtectedRoute from './components/ProtectedRoute/ProtectedRoute';

// Layout
import GuardLayout from './layouts/GuardLayout/GuardLayout';

// Guard Module Pages
import GuardDashboard from './pages/Guard/Dashboard/GuardDashboard';
import CheckPass from './pages/Guard/CheckPass/CheckPass';
import CheckHistory from './pages/Guard/CheckHistory/CheckHistory';
import GuardProfile from './pages/Guard/Profile/GuardProfile';
import Reports from './pages/Guard/Reports/Reports';
import Help from './pages/Guard/Help/Help';

// Auth / Registration Pages
import Login from './pages/Login/Login';
import ClientRegister from './pages/ClientRegister/ClientRegister';

function App() {
  return (
    <PassProvider>
      <Router>
        <Toast />
        <Routes>
          {/* Default entry point is the Official Login Page matching media_1788430109751.png */}
          <Route path="/" element={<Login />} />
          <Route path="/login" element={<Login />} />

          {/* Visitor Registration matching media_1788430064683.jpg */}
          <Route path="/register" element={<ClientRegister />} />

          {/* Single Protected Layout for Guard Portal Pages */}
          <Route
            element={
              <ProtectedRoute requireGuard={true}>
                <GuardLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/dashboard" element={<GuardDashboard />} />
            <Route path="/check-pass" element={<CheckPass />} />
            <Route path="/check-history" element={<CheckHistory />} />
            <Route path="/profile" element={<GuardProfile />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/help" element={<Help />} />

            {/* Support /guard paths as well */}
            <Route path="/guard" element={<Navigate to="/dashboard" replace />} />
            <Route path="/guard/dashboard" element={<GuardDashboard />} />
            <Route path="/guard/check-pass" element={<CheckPass />} />
            <Route path="/guard/check-history" element={<CheckHistory />} />
            <Route path="/guard/profile" element={<GuardProfile />} />
            <Route path="/guard/reports" element={<Reports />} />
            <Route path="/guard/help" element={<Help />} />
          </Route>

          {/* Fallback to Login */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    </PassProvider>
  );
}

export default App;
