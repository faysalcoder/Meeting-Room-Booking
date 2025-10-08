// src/hook/BookingsContext.jsx
import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
} from "react";
import { useDateTimeFormat } from "./useDateTimeFormat";

// const API_URL = "http://localhost/api/index.php?path=meetings";
const API_URL = "https://sop.swish.global/meeting/api/index.php?path=meetings";
const ACTIVE_USERS_URL = `${API_URL}&action=active_users`;

const BookingsContext = createContext();

/* -------------------------
   Date helpers (unchanged)
------------------------- */
const pad = (n) => String(n).padStart(2, "0");

function parseServerDateToLocalDate(value) {
  if (!value) return null;
  if (value instanceof Date) return isNaN(value.getTime()) ? null : value;

  const s = String(value).trim();
  if (!s) return null;

  if (/[zZ]$/.test(s) || /[+\-]\d{2}:\d{2}$/.test(s) || /[+\-]\d{4}$/.test(s)) {
    const d = new Date(s);
    return isNaN(d.getTime()) ? null : d;
  }

  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?/);
  if (m) {
    const [, Y, M, D, hh, mm, ss] = m;
    const d = new Date(
      parseInt(Y, 10),
      parseInt(M, 10) - 1,
      parseInt(D, 10),
      parseInt(hh, 10),
      parseInt(mm, 10),
      parseInt(ss || "0", 10)
    );
    return isNaN(d.getTime()) ? null : d;
  }

  const d = new Date(s);
  return isNaN(d.getTime()) ? null : d;
}

function dateToServerString(date) {
  const d = date instanceof Date ? date : parseServerDateToLocalDate(date);
  if (!d) return null;
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function parseDatetimeLocalInput(value) {
  if (!value) return null;
  const m = String(value).match(
    /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/
  );
  if (!m) return null;
  const [, Y, M, D, hh, mm, ss] = m;
  const d = new Date(
    parseInt(Y, 10),
    parseInt(M, 10) - 1,
    parseInt(D, 10),
    parseInt(hh, 10),
    parseInt(mm, 10),
    parseInt(ss || "0", 10)
  );
  return isNaN(d.getTime()) ? null : d;
}

function parseInputToDate(val) {
  if (!val && val !== 0) return null;
  if (val instanceof Date) return isNaN(val.getTime()) ? null : val;
  const s = String(val);
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/.test(s)) {
    return parseDatetimeLocalInput(s);
  }
  return parseServerDateToLocalDate(s);
}

/* -------------------------
   fetch helper
------------------------- */
async function fetchApi(url, options = {}) {
  const res = await fetch(url, options);
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  if (!res.ok) {
    const err = new Error(data?.message || `Network error: ${res.status}`);
    err.status = res.status;
    err.body = data;
    throw err;
  }
  return data;
}

/* -------------------------
   Provider
------------------------- */
export function BookingsProvider({ children }) {
  const { formatDate, formatTime } = useDateTimeFormat();
  const [bookings, setBookings] = useState([]);
  const [pendingBookings, setPendingBookings] = useState([]);
  const [activeUsers, setActiveUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null); // ❌ only errors
  const [success, setSuccess] = useState(null); // ✅ new overlay

  // action state
  const inFlight = useRef({
    add: false,
    update: false,
    approve: false,
    decline: false,
    deletePending: false,
    delete: false,
  });
  const [actionState, setActionState] = useState({ ...inFlight.current });

  // concurrent request counter
  const inFlightCount = useRef(0);
  const startLoading = () => {
    inFlightCount.current += 1;
    if (inFlightCount.current === 1) setLoading(true);
  };
  const stopLoading = () => {
    inFlightCount.current = Math.max(0, inFlightCount.current - 1);
    if (inFlightCount.current === 0) setLoading(false);
  };

  const withLoading = async (actionOrFn, fnMaybe) => {
    let actionName = null;
    let fn = null;
    if (typeof actionOrFn === "string") {
      actionName = actionOrFn;
      fn = fnMaybe;
    } else {
      fn = actionOrFn;
    }

    if (actionName) {
      if (inFlight.current[actionName]) {
        return { error: "Already submitting" };
      }
      inFlight.current[actionName] = true;
      setActionState((p) => ({ ...p, [actionName]: true }));
    }

    startLoading();
    try {
      return await fn();
    } finally {
      stopLoading();
      if (actionName) {
        inFlight.current[actionName] = false;
        setActionState((p) => ({ ...p, [actionName]: false }));
      }
    }
  };

  /* -------------------------
     Message helpers
  ------------------------- */
  const showMessage = (msg, type = "error", timeout = 3000) => {
    setMessage({ text: msg, type });
    setTimeout(() => setMessage(null), timeout);
  };

  const showSuccess = (msg, timeout = 2000) => {
    setSuccess({ text: msg });
    setTimeout(() => setSuccess(null), timeout);
  };

  // lock body scroll while loading
  useEffect(() => {
    const original = document?.body?.style?.overflow;
    if (loading) {
      document.body.style.overflow = "hidden";
    } else if (original !== undefined) {
      document.body.style.overflow = original || "";
    }
    return () => {
      if (original !== undefined) document.body.style.overflow = original || "";
    };
  }, [loading]);

  /* -------------------------
     Fetch initial data
  ------------------------- */
  useEffect(() => {
    withLoading(async () => {
      await Promise.all([
        fetchBookings(),
        fetchPendingBookings(),
        fetchActiveUsers(),
      ]);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchBookings = async () => {
    try {
      const data = await fetchApi(API_URL);
      setBookings(
        (data || []).map((b) => ({
          ...b,
          start: parseServerDateToLocalDate(b.start),
          end: parseServerDateToLocalDate(b.end),
        }))
      );
      return { success: true };
    } catch (err) {
      showMessage("Failed to load bookings");
      return { error: err.message };
    }
  };

  const fetchPendingBookings = async () => {
    try {
      const data = await fetchApi(`${API_URL}&action=pending`);
      setPendingBookings(
        (data || []).map((b) => ({
          ...b,
          start: parseServerDateToLocalDate(b.start),
          end: parseServerDateToLocalDate(b.end),
        }))
      );
      return { success: true };
    } catch (err) {
      showMessage("Failed to load pending bookings");
      return { error: err.message };
    }
  };

  const fetchActiveUsers = async () => {
    try {
      const data = await fetchApi(ACTIVE_USERS_URL);
      setActiveUsers(data || []);
      return { success: true };
    } catch (err) {
      showMessage("Failed to load active users");
      return { error: err.message };
    }
  };

  /* -------------------------
     CRUD operations
  ------------------------- */
  const addBooking = async (booking) => {
    return withLoading("add", async () => {
      const startDate = parseInputToDate(booking.start);
      const endDate = parseInputToDate(booking.end);

      if (!startDate || !endDate) {
        showMessage("Invalid start or end date");
        return { error: "Invalid dates" };
      }
      if (startDate >= endDate) {
        showMessage("Start must be before end");
        return { error: "Start must be before end" };
      }

      const conflict = bookings.some(
        (b) =>
          String(b.roomId) === String(booking.roomId) &&
          startDate < b.end &&
          endDate > b.start
      );
      if (conflict) {
        showMessage("Conflict with approved booking");
        return { error: "Conflict" };
      }

      try {
        const payload = {
          title: booking.title ?? booking.agenda ?? "",
          team: booking.team ?? "",
          department: booking.department ?? "",
          roomId: booking.roomId,
          employee_id: booking.employee_id ?? booking.employeeId ?? "",
          start: dateToServerString(startDate),
          end: dateToServerString(endDate),
        };

        const saved = await fetchApi(API_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        setPendingBookings((prev) => [
          ...prev,
          {
            ...saved,
            start: parseServerDateToLocalDate(saved.start),
            end: parseServerDateToLocalDate(saved.end),
          },
        ]);
        showSuccess("Booking added successfully ✅");
        return { success: true, pending: saved };
      } catch (err) {
        showMessage(err.message || "Server error");
        return { error: err.message };
      }
    });
  };

  const approvePendingBooking = async (pendingId) => {
    return withLoading("approve", async () => {
      try {
        const approved = await fetchApi(
          `${API_URL}&action=approve&id=${pendingId}`,
          { method: "PUT" }
        );
        setBookings((prev) => [
          ...prev,
          {
            ...approved,
            start: parseServerDateToLocalDate(approved.start),
            end: parseServerDateToLocalDate(approved.end),
          },
        ]);
        setPendingBookings((prev) => prev.filter((p) => p.id !== pendingId));
        showSuccess("Booking approved successfully ✅");
        return { success: true, booking: approved };
      } catch (err) {
        showMessage(err.message || "Server error");
        return { error: err.message };
      }
    });
  };

  const declinePendingBooking = async (
    pendingId,
    reason = "",
    declined_by = ""
  ) => {
    return withLoading("decline", async () => {
      try {
        const res = await fetch(`${API_URL}&action=decline&id=${pendingId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ reason, declined_by }),
        });
        const data = await res.json().catch(() => null);
        if (!res.ok) throw new Error(data?.message || "Decline failed");

        setPendingBookings((prev) =>
          prev.map((p) =>
            p.id === pendingId
              ? {
                  ...p,
                  ...data,
                  start: parseServerDateToLocalDate(data.start),
                  end: parseServerDateToLocalDate(data.end),
                }
              : p
          )
        );
        showSuccess("Booking declined ❌");
        return { success: true, row: data };
      } catch (err) {
        showMessage(err.message || "Server error");
        return { error: err.message };
      }
    });
  };

  const deletePendingPermanently = async (pendingId) => {
    return withLoading("deletePending", async () => {
      try {
        const res = await fetch(`${API_URL}&action=pending&id=${pendingId}`, {
          method: "DELETE",
        });
        if (!res.ok) throw new Error("Delete failed");
        setPendingBookings((prev) => prev.filter((p) => p.id !== pendingId));
        showSuccess("Pending booking deleted 🗑️");
        return { success: true };
      } catch (err) {
        showMessage(err.message || "Server error");
        return { error: err.message };
      }
    });
  };

  const updateBooking = async (id, updated) => {
    return withLoading("update", async () => {
      try {
        const startDate = parseInputToDate(updated.start);
        const endDate = parseInputToDate(updated.end);
        if (!startDate || !endDate) throw new Error("Invalid dates");
        if (startDate >= endDate) throw new Error("Start must be before end");

        const payload = {
          title: updated.title ?? updated.agenda ?? "",
          team: updated.team ?? "",
          department: updated.department ?? "",
          roomId: updated.roomId,
          employee_id: updated.employee_id ?? updated.employeeId ?? "",
          start: dateToServerString(startDate),
          end: dateToServerString(endDate),
        };

        const updatedBooking = await fetchApi(`${API_URL}&id=${id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        setBookings((prev) =>
          prev.map((b) =>
            b.id === id
              ? {
                  ...b,
                  ...updatedBooking,
                  start: parseServerDateToLocalDate(updatedBooking.start),
                  end: parseServerDateToLocalDate(updatedBooking.end),
                }
              : b
          )
        );
        showSuccess("Booking updated successfully ✅");
        return { success: true };
      } catch (err) {
        showMessage(err.message || "Server error");
        return { error: err.message };
      }
    });
  };

  const deleteBooking = async (id) => {
    return withLoading("delete", async () => {
      try {
        const res = await fetch(`${API_URL}&id=${id}`, { method: "DELETE" });
        if (!res.ok) throw new Error("Delete failed");
        setBookings((prev) => prev.filter((b) => b.id !== id));
        showSuccess("Booking deleted 🗑️");
        return { success: true };
      } catch (err) {
        showMessage(err.message || "Server error");
        return { error: err.message };
      }
    });
  };

  const isActionInFlight = (name) => !!actionState[name];

  return (
    <BookingsContext.Provider
      value={{
        allBookings: bookings,
        pendingBookings,
        userBookings: bookings,
        activeUsers,
        addBooking,
        updateBooking,
        deleteBooking,
        fetchBookings,
        fetchPendingBookings,
        approvePendingBooking,
        declinePendingBooking,
        deletePendingPermanently,
        fetchActiveUsers,
        loading,
        message, // errors
        success, // ✅ overlay
        formatDate,
        formatTime,
        isActionInFlight,
        actionState,
        __helpers: {
          parseServerDateToLocalDate,
          dateToServerString,
          parseInputToDate,
        },
      }}
    >
      {children}
    </BookingsContext.Provider>
  );
}

export function useBookings() {
  return useContext(BookingsContext);
}
