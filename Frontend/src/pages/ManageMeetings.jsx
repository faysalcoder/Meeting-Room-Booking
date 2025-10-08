// file: src/pages/ManageMeetings.jsx
import React, { useState, useEffect, useMemo } from "react";
import { useBookings } from "../hook/BookingsContext.jsx";
import { useAuth } from "../hook/AuthContext.jsx";
import rooms from "../data/dummyRooms.js"; // for display
import users from "../data/dummyUsers.js"; // optional
import { useDateTimeFormat } from "../hook/useDateTimeFormat.js";

export default function ManageMeetings() {
  const { authUser } = useAuth();
  const {
    allBookings,
    pendingBookings,
    fetchBookings,
    fetchPendingBookings,
    updateBooking,
    deleteBooking,
    approvePendingBooking,
    declinePendingBooking,
    deletePendingPermanently,
    __helpers,
  } = useBookings();

  const { formatDateTime } = useDateTimeFormat();

  const [editingBooking, setEditingBooking] = useState(null);
  const [form, setForm] = useState({});
  const [filterMonth, setFilterMonth] = useState("all");
  const [filterYear, setFilterYear] = useState("all");
  const [declineModal, setDeclineModal] = useState({
    open: false,
    pending: null,
    reason: "",
  });
  const [conflictModal, setConflictModal] = useState({
    open: false,
    conflict: null,
  });

  useEffect(() => {
    fetchBookings();
    fetchPendingBookings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // helper: get display room name
  const getRoomName = (id) => {
    const room = rooms.find((r) => r.id === parseInt(id, 10));
    return room ? room.name : `Room ${id}`;
  };

  // safe parse date (bookings are already Date objects thanks to provider)
  const toDate = (d) => (d instanceof Date ? d : d ? new Date(d) : null);

  // Produce a datetime-local value from a Date (local time)
  const toLocalInputValue = (date) => {
    if (!date) return "";
    const d = date instanceof Date ? date : new Date(date);
    const pad = (n) => String(n).padStart(2, "0");
    const YYYY = d.getFullYear();
    const MM = pad(d.getMonth() + 1);
    const DD = pad(d.getDate());
    const hh = pad(d.getHours());
    const mm = pad(d.getMinutes());
    return `${YYYY}-${MM}-${DD}T${hh}:${mm}`;
  };

  // compute available year options from data (approved+pending)
  const allYears = useMemo(() => {
    const years = new Set();
    [...allBookings, ...pendingBookings].forEach((b) => {
      const dt = toDate(b.start);
      if (dt) years.add(dt.getFullYear());
    });
    if (years.size === 0) {
      years.add(new Date().getFullYear());
    }
    return Array.from(years).sort((a, b) => b - a);
  }, [allBookings, pendingBookings]);

  // filter function (by start date)
  const matchesFilter = (b) => {
    const dt = toDate(b.start);
    if (!dt) return false;
    if (
      filterMonth !== "all" &&
      dt.getMonth() + 1 !== parseInt(filterMonth, 10)
    )
      return false;
    if (filterYear !== "all" && dt.getFullYear() !== parseInt(filterYear, 10))
      return false;
    return true;
  };

  // Use numeric timestamp sort (safe)
  const approvedFiltered = allBookings
    .filter(matchesFilter)
    .slice()
    .sort(
      (a, b) =>
        (toDate(a.start)?.getTime() || 0) - (toDate(b.start)?.getTime() || 0)
    );

  const pendingFiltered = pendingBookings
    .filter(matchesFilter)
    .slice()
    .sort(
      (a, b) =>
        (toDate(a.start)?.getTime() || 0) - (toDate(b.start)?.getTime() || 0)
    );

  // Edit handlers for approved bookings
  const handleEdit = (booking) => {
    setEditingBooking(booking);
    setForm({
      agenda: booking.title || "",
      team: booking.team || "",
      department: booking.department || "",
      roomId: booking.roomId !== undefined ? String(booking.roomId) : "",
      // IMPORTANT: use local representation so input shows the same time user originally scheduled
      start: toLocalInputValue(booking.start),
      end: toLocalInputValue(booking.end),
      employeeId: booking.employee_id || "",
    });
  };

  const handleUpdate = async () => {
    if (!editingBooking) return;

    // Basic validations
    if (!form.start || !form.end) {
      alert("Please provide start and end times.");
      return;
    }

    // Do NOT convert to toISOString (avoids timezone shift). Provider expects
    // a "datetime-local" style string (YYYY-MM-DDTHH:MM) or Date; provider will parse and send server-local DATETIME.
    const payload = {
      agenda: form.agenda,
      team: form.team,
      department: form.department,
      roomId: parseInt(form.roomId, 10) || editingBooking.roomId,
      start: form.start, // string "YYYY-MM-DDTHH:MM"
      end: form.end,
      employeeId: form.employeeId || editingBooking.employee_id,
    };

    const res = await updateBooking(editingBooking.id, payload);
    if (res?.error) {
      if (res?.conflict) {
        setConflictModal({ open: true, conflict: res.conflict });
      } else {
        alert("Failed to update: " + (res.error || "Unknown error"));
      }
    } else {
      // success: refresh lists from server (provider already updated local state)
      await fetchBookings();
      setEditingBooking(null);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this meeting?"))
      return;
    await deleteBooking(id);
    await fetchBookings();
  };

  // Approve pending
  const handleApprove = async (p) => {
    if (
      !window.confirm(
        `Approve booking "${p.title}" (${getRoomName(p.roomId)})?`
      )
    )
      return;
    const res = await approvePendingBooking(p.id);
    if (res?.error) {
      if (res.conflict) {
        setConflictModal({ open: true, conflict: res.conflict });
      } else {
        alert("Failed to approve: " + (res.error || "Unknown error"));
      }
    } else {
      await fetchBookings();
      await fetchPendingBookings();
    }
  };

  // Open decline modal
  const openDecline = (p) =>
    setDeclineModal({ open: true, pending: p, reason: "" });

  // Confirm decline
  const confirmDecline = async () => {
    const p = declineModal.pending;
    if (!p) return;
    const declined_by =
      (authUser && (authUser.name || authUser.username)) || "admin";
    const res = await declinePendingBooking(
      p.id,
      declineModal.reason,
      declined_by
    );
    if (res?.error) {
      alert("Failed to decline: " + (res.error || "Unknown"));
    } else {
      await fetchPendingBookings();
    }
    setDeclineModal({ open: false, pending: null, reason: "" });
  };

  // Permanently delete a declined/pending row (admin)
  const handleDeletePendingPermanent = async (p) => {
    if (!window.confirm("Permanently delete this pending entry?")) return;
    await deletePendingPermanently(p.id);
    await fetchPendingBookings();
  };

  return (
    <div className="container">
      <h2 className="mb-4">📝 Manage Meetings</h2>

      {/* Filters */}
      <div className="row mb-3">
        <div className="col-auto">
          <label className="form-label">Month</label>
          <select
            className="form-select"
            value={filterMonth}
            onChange={(e) => setFilterMonth(e.target.value)}
          >
            <option value="all">All months</option>
            <option value="1">January</option>
            <option value="2">February</option>
            <option value="3">March</option>
            <option value="4">April</option>
            <option value="5">May</option>
            <option value="6">June</option>
            <option value="7">July</option>
            <option value="8">August</option>
            <option value="9">September</option>
            <option value="10">October</option>
            <option value="11">November</option>
            <option value="12">December</option>
          </select>
        </div>

        <div className="col-auto">
          <label className="form-label">Year</label>
          <select
            className="form-select"
            value={filterYear}
            onChange={(e) => setFilterYear(e.target.value)}
          >
            <option value="all">All years</option>
            {allYears.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>

        <div className="col-auto align-self-end">
          <button
            className="btn btn-outline-secondary"
            onClick={() => {
              setFilterMonth("all");
              setFilterYear("all");
            }}
          >
            Reset
          </button>
        </div>
      </div>

      {/* Approved Meetings */}
      <h4>✅ Approved Meetings ({approvedFiltered.length})</h4>
      {approvedFiltered.length === 0 ? (
        <div className="alert alert-info">
          No approved meetings for selection.
        </div>
      ) : (
        <div className="table-responsive mb-4">
          <table className="table table-striped table-hover">
            <thead>
              <tr>
                <th>Agenda</th>
                <th>Subwing</th>
                <th>Wing</th>
                <th>Room</th>
                <th>Start</th>
                <th>End</th>
                <th>Employee ID</th>
                {authUser?.role === "admin" && <th>User</th>}
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {approvedFiltered.map((b) => (
                <tr key={b.id}>
                  <td>{b.title}</td>
                  <td>{b.team}</td>
                  <td>{b.department}</td>
                  <td>{getRoomName(b.roomId)}</td>
                  <td>{formatDateTime(toDate(b.start))}</td>
                  <td>{formatDateTime(toDate(b.end))}</td>
                  <td>{b.employee_id}</td>
                  {authUser?.role === "admin" && <td>{b.name}</td>}
                  <td>
                    <span className="badge bg-success">Approved</span>
                  </td>
                  <td>
                    <button
                      className="btn btn-sm btn-warning me-1"
                      onClick={() => handleEdit(b)}
                    >
                      Edit
                    </button>
                    <button
                      className="btn btn-sm btn-danger"
                      onClick={() => handleDelete(b.id)}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Pending & Declined */}
      <h4>⏳ Pending / Declined ({pendingFiltered.length})</h4>
      {pendingFiltered.length === 0 ? (
        <div className="alert alert-info">
          No pending bookings for selection.
        </div>
      ) : (
        <div className="table-responsive mb-4">
          <table className="table table-striped">
            <thead>
              <tr>
                <th>Agenda</th>
                <th>Room</th>
                <th>Start</th>
                <th>End</th>
                <th>Requested By</th>
                <th>Status</th>
                <th>Decline Reason</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {pendingFiltered.map((p) => (
                <tr key={p.id}>
                  <td>{p.title}</td>
                  <td>{getRoomName(p.roomId)}</td>
                  <td>{formatDateTime(toDate(p.start))}</td>
                  <td>{formatDateTime(toDate(p.end))}</td>
                  <td>{p.name || p.employee_id}</td>
                  <td>
                    {p.status === "pending" ? (
                      <span className="badge bg-warning text-dark">
                        Pending
                      </span>
                    ) : (
                      <span className="badge bg-danger">Declined</span>
                    )}
                  </td>
                  <td style={{ maxWidth: 240, whiteSpace: "normal" }}>
                    {p.decline_reason || "—"}
                  </td>
                  <td>
                    {p.status === "pending" && authUser?.role === "admin" && (
                      <>
                        <button
                          className="btn btn-sm btn-success me-2"
                          onClick={() => handleApprove(p)}
                        >
                          ✅ Approve
                        </button>
                        <button
                          className="btn btn-sm btn-danger me-2"
                          onClick={() => openDecline(p)}
                        >
                          ❌ Decline
                        </button>
                      </>
                    )}
                    {p.status === "declined" && authUser?.role === "admin" && (
                      <button
                        className="btn btn-sm btn-outline-danger"
                        onClick={() => handleDeletePendingPermanent(p)}
                      >
                        🗑 Delete
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Edit Modal for Approved Meetings */}
      {editingBooking && (
        <div
          className="modal show d-block"
          tabIndex="-1"
          style={{ background: "rgba(0,0,0,0.5)" }}
        >
          <div className="modal-dialog">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Edit Meeting</h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setEditingBooking(null)}
                ></button>
              </div>
              <div className="modal-body">
                <div className="mb-3">
                  <label className="form-label">Agenda</label>
                  <input
                    type="text"
                    className="form-control"
                    value={form.agenda}
                    onChange={(e) =>
                      setForm({ ...form, agenda: e.target.value })
                    }
                  />
                </div>

                <div className="mb-3">
                  <label className="form-label">Subwing</label>
                  <input
                    type="text"
                    className="form-control"
                    value={form.team}
                    onChange={(e) => setForm({ ...form, team: e.target.value })}
                  />
                </div>

                <div className="mb-3">
                  <label className="form-label">Wing</label>
                  <input
                    type="text"
                    className="form-control"
                    value={form.department}
                    onChange={(e) =>
                      setForm({ ...form, department: e.target.value })
                    }
                  />
                </div>

                <div className="mb-3">
                  <label className="form-label">Room</label>
                  <select
                    className="form-select"
                    value={form.roomId}
                    onChange={(e) =>
                      setForm({ ...form, roomId: e.target.value })
                    }
                  >
                    <option value="">-- Select a Room --</option>
                    {rooms.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="mb-3">
                  <label className="form-label">Start</label>
                  <input
                    type="datetime-local"
                    className="form-control"
                    value={form.start}
                    onChange={(e) =>
                      setForm({ ...form, start: e.target.value })
                    }
                  />
                </div>

                <div className="mb-3">
                  <label className="form-label">End</label>
                  <input
                    type="datetime-local"
                    className="form-control"
                    value={form.end}
                    onChange={(e) => setForm({ ...form, end: e.target.value })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  className="btn btn-secondary"
                  onClick={() => setEditingBooking(null)}
                >
                  Cancel
                </button>
                <button className="btn btn-primary" onClick={handleUpdate}>
                  Save Changes
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Decline Modal */}
      {declineModal.open && (
        <div
          className="modal show d-block"
          tabIndex="-1"
          style={{ background: "rgba(0,0,0,0.5)" }}
        >
          <div className="modal-dialog">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Decline Booking</h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() =>
                    setDeclineModal({ open: false, pending: null, reason: "" })
                  }
                ></button>
              </div>
              <div className="modal-body">
                <p>
                  Decline booking:{" "}
                  <strong>{declineModal.pending?.title}</strong>
                </p>
                <div className="mb-3">
                  <label className="form-label">Reason (optional)</label>
                  <textarea
                    className="form-control"
                    rows="4"
                    value={declineModal.reason}
                    onChange={(e) =>
                      setDeclineModal((d) => ({ ...d, reason: e.target.value }))
                    }
                  ></textarea>
                </div>
              </div>
              <div className="modal-footer">
                <button
                  className="btn btn-secondary"
                  onClick={() =>
                    setDeclineModal({ open: false, pending: null, reason: "" })
                  }
                >
                  Cancel
                </button>
                <button className="btn btn-danger" onClick={confirmDecline}>
                  Confirm Decline
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Conflict Modal */}
      {conflictModal.open && (
        <div
          className="modal show d-block"
          tabIndex="-1"
          style={{ background: "rgba(0,0,0,0.5)" }}
        >
          <div className="modal-dialog">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Conflict Detected</h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() =>
                    setConflictModal({ open: false, conflict: null })
                  }
                ></button>
              </div>
              <div className="modal-body">
                <p>A conflict was found with an existing approved meeting:</p>
                <pre style={{ whiteSpace: "pre-wrap" }}>
                  {JSON.stringify(conflictModal.conflict, null, 2)}
                </pre>
                <p>
                  Please resolve the conflict before approving (or decline the
                  pending booking).
                </p>
              </div>
              <div className="modal-footer">
                <button
                  className="btn btn-secondary"
                  onClick={() =>
                    setConflictModal({ open: false, conflict: null })
                  }
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
