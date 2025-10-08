import React from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import DashboardLayout from "./layout/DashboardLayout.jsx";
import CalendarPage from "./pages/Calendar/CalendarPage.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import ManageMeetings from "./pages/ManageMeetings.jsx";
import Reports from "./pages/Reports.jsx";

import { BookingsProvider } from "./hook/BookingsContext.jsx";
import { AuthProvider, useAuth } from "./hook/AuthContext.jsx";
import LoadingModal, { SuccessOverlay } from "./components/LoadingModal.jsx"; // 👈 global loading modal

// Protected route component
function PrivateRoute({ children }) {
  const { authUser, loading } = useAuth();

  if (loading) {
    return (
      <div className="d-flex vh-100 justify-content-center align-items-center bg-light">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading authentication...</span>
        </div>
      </div>
    );
  }

  return authUser ? children : <Navigate to="/login" />;
}

export default function App() {
  return (
    <Router basename="/meeting">
      <AuthProvider>
        <BookingsProvider>
          {/* Global loading overlay always available */}
          <LoadingModal />
          <SuccessOverlay />

          <Routes>
            {/* Public */}
            <Route path="/login" element={<LoginPage />} />

            {/* Protected */}
            <Route
              path="/"
              element={
                <PrivateRoute>
                  <DashboardLayout />
                </PrivateRoute>
              }
            >
              <Route index element={<Navigate to="/dashboard" />} />
              <Route path="dashboard" element={<Dashboard />} />
              <Route path="calendar" element={<CalendarPage />} />
              <Route path="manage-meetings" element={<ManageMeetings />} />
              <Route path="reports" element={<Reports />} />
            </Route>

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        </BookingsProvider>
      </AuthProvider>
    </Router>
  );
}
