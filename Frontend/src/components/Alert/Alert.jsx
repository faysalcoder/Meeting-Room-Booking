import React, { useEffect } from "react";
import "bootstrap/dist/css/bootstrap.min.css";
import "./Alert.css"; // we'll add animation styles

export default function Alert({
  type = "success",
  message,
  onClose,
  duration = 3000,
}) {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose && onClose();
    }, duration);
    return () => clearTimeout(timer);
  }, [duration, onClose]);

  return (
    <div className={`custom-alert alert alert-${type} fade-in`}>
      <span>{message}</span>
      <button type="button" className="btn-close" onClick={onClose}></button>
    </div>
  );
}
