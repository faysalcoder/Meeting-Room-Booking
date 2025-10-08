// ProtectedRoute.jsx
import React from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../hook/AuthContext.jsx";

export default function ProtectedRoute({ children }) {
  const { authUser } = useAuth();

  if (!authUser) {
    return <Navigate to="/login" />; // redirect to login if not logged in
  }

  return children; // allow access if logged in
}
