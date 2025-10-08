import { useState, useEffect } from "react";
import { loadBookings, saveBookings } from "../data/storage";

export default function useBookings() {
  const [bookings, setBookings] = useState([]);

  // Load bookings from localStorage on mount
  useEffect(() => {
    const storedBookings = loadBookings(); // array from storage
    // Convert start/end strings to Date objects
    const parsedBookings = storedBookings.map((b) => ({
      ...b,
      start: new Date(b.start),
      end: new Date(b.end),
    }));
    setBookings(parsedBookings);
  }, []);

  // Save bookings whenever they change
  useEffect(() => {
    if (bookings.length > 0) {
      const saveable = bookings.map((b) => ({
        ...b,
        start: b.start.toISOString(),
        end: b.end.toISOString(),
      }));
      saveBookings(saveable);
    }
  }, [bookings]);

  const addBooking = ({
    date,
    startTime,
    endTime,
    agenda,
    team,
    department,
    roomId,
  }) => {
    if (!date || !startTime || !endTime) return false;

    const start = new Date(`${date}T${startTime}`);
    const end = new Date(`${date}T${endTime}`);

    // Conflict detection
    const conflict = bookings.some(
      (b) =>
        parseInt(b.roomId) === parseInt(roomId) &&
        start < b.end &&
        end > b.start
    );

    if (conflict) {
      alert("This room is already booked at this time!");
      return false;
    }

    const newBooking = {
      id: Date.now(),
      agenda,
      team,
      department,
      roomId: parseInt(roomId),
      start,
      end,
    };

    setBookings((prev) => [...prev, newBooking]);
    alert("✅ Meeting booked successfully!");
    return true;
  };

  return { bookings, addBooking };
}
