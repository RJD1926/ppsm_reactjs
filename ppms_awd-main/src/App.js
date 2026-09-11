import React from 'react';
import About from './pages/About';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';

export default function App() {
  // Simple custom router based on browser pathname
  const path = window.location.pathname;

  switch (path) {
    case '/':
    case '/about':
      return <About />;
    case '/login':
      return <Login />;
    case '/register':
      return <Register />;
    case '/dashboard':
      return <Dashboard />;
    default:
      return (
        <div className="d-flex flex-column justify-content-center align-items-center bg-navy-dark text-white min-vh-100">
          <h1 className="display-4 fw-bold text-danger">404</h1>
          <p className="lead">Page Not Found</p>
          <a href="/about" className="btn btn-cyan px-4 py-2 mt-3 text-decoration-none text-navy-dark">
            Go to PORTPASS Portal
          </a>
        </div>
      );
  }
}
