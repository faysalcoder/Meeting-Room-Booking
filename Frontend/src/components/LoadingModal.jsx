// src/components/LoadingModal.jsx
import React from "react";
import { useBookings } from "../hook/BookingsContext";
import "../index.css"; // ensures modal/spinner CSS is loaded (or import your global css)

function capitalize(s) {
  if (!s) return "";
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export default function LoadingModal() {
  const { loading, actionState, message } = useBookings();
  if (!loading) return null;

  const activeActions = Object.keys(actionState).filter((k) => actionState[k]);
  let label = "Loading...";
  if (activeActions.length === 1) {
    label = `${capitalize(activeActions[0])}...`;
  } else if (activeActions.length > 1) {
    label = "Working...";
  }

  return (
    <div
      className="loading-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Loading"
      aria-busy="true"
    >
      <div className="loading-modal">
        <div className="spinner" aria-hidden="true" />
        <div className="loading-text">{label}</div>
        {message?.text && <div className="loading-subtext">{message.text}</div>}
      </div>
    </div>
  );
}

function SuccessOverlay() {
  const { success } = useBookings();
  if (!success) return null;

  return (
    <div
      className="position-fixed top-0 start-0 w-100 h-100 d-flex justify-content-center align-items-center bg-dark bg-opacity-25"
      style={{ zIndex: 3000 }}
    >
      <div className="bg-white p-4 rounded-3 shadow text-center d-flex flex-column align-items-center animate__animated animate__zoomIn">
        <div className="text-success mb-2" style={{ fontSize: "3rem" }}>
          ✅
        </div>
        <div className="fw-semibold">{success.text}</div>
      </div>
    </div>
  );
}
export { SuccessOverlay };
