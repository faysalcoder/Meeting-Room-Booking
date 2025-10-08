// src/hooks/useDateTimeFormat.js
import { useCallback } from "react";

export function useDateTimeFormat() {
  // Format time as 12-hour without seconds: 3:00 PM
  const formatTime = useCallback((date) => {
    if (!date) return "";
    const d = new Date(date);
    let hours = d.getHours();
    const minutes = d.getMinutes();
    const ampm = hours >= 12 ? "PM" : "AM";
    hours = hours % 12 || 12;
    const mins = minutes.toString().padStart(2, "0");
    return `${hours}:${mins} ${ampm}`;
  }, []);

  // Format date as 30 Sep 2025
  const formatDate = useCallback((date) => {
    if (!date) return "";
    const d = new Date(date);
    const day = d.getDate();
    const monthNames = [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec",
    ];
    const month = monthNames[d.getMonth()];
    const year = d.getFullYear();
    return `${day} ${month} ${year}`;
  }, []);

  // Combined: "30 Sep 2025 3:00 PM"
  const formatDateTime = useCallback(
    (date) => {
      return `${formatDate(date)} - ${formatTime(date)}`;
    },
    [formatDate, formatTime]
  );

  return { formatTime, formatDate, formatDateTime };
}
