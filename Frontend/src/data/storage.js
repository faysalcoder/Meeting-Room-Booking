// src/data/storage.js
const STORAGE_KEY = "bookings";

// Save bookings into localStorage
export function saveBookings(bookings) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
  } catch (e) {
    console.error("Failed to save bookings:", e);
  }
}

// Load bookings from localStorage
export function loadBookings() {
  try {
    const data = localStorage.getItem(STORAGE_KEY);

    return data ? JSON.parse(data) : [];
  } catch (e) {
    console.error("Failed to load bookings:", e);
    return [];
  }
}
