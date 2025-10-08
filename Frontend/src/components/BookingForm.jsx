import React, { useState, useEffect } from "react";
import Flatpickr from "react-flatpickr";
import "bootstrap/dist/css/bootstrap.min.css";
import "flatpickr/dist/flatpickr.min.css";
import rooms from "../data/dummyRooms.js";
import { useBookings } from "../hook/BookingsContext.jsx";

/**
 * BookingForm
 * Props:
 *  - defaultDate
 *  - defaultRoom
 *  - defaultStartTime
 *  - defaultEndTime
 *  - defaultDepartment (optional)
 *  - defaultTeam (optional)
 *  - onSuccess
 */
export default function BookingForm({
  defaultDate,
  defaultRoom,
  defaultStartTime,
  defaultEndTime,
  defaultDepartment = "",
  defaultTeam = "",
  onSuccess,
}) {
  const { addBooking, isActionInFlight } = useBookings();
  const submitting = isActionInFlight("add");

  const DEPARTMENTS = {
    "Brand & Communications": [
      "Web Team",
      "Art Team",
      "Copywrite Team",
      "Media Team",
      "Other",
    ],
    "Business Development": ["Other"],
    "Human Resources": ["Other"],
    Sales: ["Other"],
    "Supply Chain Management": ["Other"],
    "Accounts & Finance": ["Other"],
    "Operations And D&T": ["Other"],
    "Top Management": ["Other"],
  };

  const getTeamsForDepartment = (dept) =>
    Array.isArray(DEPARTMENTS[dept]) ? DEPARTMENTS[dept] : [];

  const [form, setForm] = useState({
    employeeId: "",
    agenda: "",
    team: defaultTeam || "",
    department: defaultDepartment || "",
    roomId: defaultRoom || "",
    date: defaultDate || new Date(),
    startTime: defaultStartTime || null,
    endTime: defaultEndTime || null,
  });

  const [error, setError] = useState("");

  // Load employee ID from localStorage when component mounts
  useEffect(() => {
    const employeeId = localStorage.getItem("employee_id") || "";
    setForm((prev) => ({ ...prev, employeeId }));
  }, []);

  // Initialize defaults (date/time/room/department/team)
  useEffect(() => {
    const now = new Date();
    const dateObj =
      defaultDate instanceof Date ? defaultDate : new Date(defaultDate || now);

    let start =
      defaultStartTime instanceof Date ? defaultStartTime : new Date(dateObj);
    let end = defaultEndTime instanceof Date ? defaultEndTime : new Date(start);

    if (
      !defaultStartTime &&
      dateObj.toDateString() === now.toDateString() &&
      now.getHours() < 23
    ) {
      start.setHours(now.getHours() + 1, 0, 0, 0);
      end = new Date(start.getTime() + 60 * 60 * 1000);
    } else if (!defaultStartTime) {
      start.setHours(9, 0, 0, 0);
      end = new Date(start.getTime() + 60 * 60 * 1000);
    }

    const chosenDept = defaultDepartment || form.department;
    let chosenTeam = defaultTeam || form.team;
    const deptTeams = getTeamsForDepartment(chosenDept);
    if (chosenTeam && deptTeams.length && !deptTeams.includes(chosenTeam)) {
      chosenTeam = "";
    } else if (!chosenTeam && deptTeams.length) {
      chosenTeam = "";
    }

    setForm((prev) => ({
      ...prev,
      date: dateObj,
      startTime: start,
      endTime: end,
      roomId: defaultRoom || prev.roomId,
      department: chosenDept || prev.department,
      team: chosenTeam || prev.team,
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    defaultDate,
    defaultRoom,
    defaultStartTime,
    defaultEndTime,
    defaultDepartment,
    defaultTeam,
  ]);

  const handleChange = (e) => {
    setError("");
    const { name, value } = e.target;

    if (name === "department") {
      const newDept = value;
      const teamsForNewDept = getTeamsForDepartment(newDept);
      let newTeam = "";
      if (defaultTeam && teamsForNewDept.includes(defaultTeam)) {
        newTeam = defaultTeam;
      }
      setForm((prev) => ({
        ...prev,
        department: newDept,
        team: newTeam,
      }));
      return;
    }

    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleStartChange = (dates) => {
    if (!dates[0]) return;
    const start = dates[0];
    let newEnd =
      form.endTime && form.endTime > start
        ? form.endTime
        : new Date(start.getTime() + 60 * 60 * 1000);
    setForm((prev) => ({ ...prev, startTime: start, endTime: newEnd }));
  };

  const handleEndChange = (dates) => {
    if (!dates[0]) return;
    setForm((prev) => ({ ...prev, endTime: dates[0] }));
  };

  const formatFlatpickrTime = (date) => {
    if (!date) return "";
    let hours = date.getHours();
    const minutes = date.getMinutes();
    const ampm = hours >= 12 ? "PM" : "AM";
    hours = hours % 12;
    if (hours === 0) hours = 12;
    return `${hours}:${minutes.toString().padStart(2, "0")} ${ampm}`;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const {
      employeeId,
      agenda,
      team,
      department,
      roomId,
      date,
      startTime,
      endTime,
    } = form;

    if (
      !employeeId ||
      !agenda ||
      !team ||
      !department ||
      !roomId ||
      !date ||
      !startTime ||
      !endTime
    ) {
      setError("⚠️ Please fill all fields");
      return;
    }

    const start = new Date(date);
    start.setHours(startTime.getHours(), startTime.getMinutes(), 0, 0);

    const end = new Date(date);
    end.setHours(endTime.getHours(), endTime.getMinutes(), 0, 0);

    const now = new Date();
    if (start < now) {
      setError("⚠️ You cannot book in the past!");
      return;
    }
    if (end <= start) {
      setError("⚠️ End time must be after start time!");
      return;
    }

    const newBooking = {
      employeeId,
      agenda,
      team,
      department,
      roomId: parseInt(roomId, 10),
      start,
      end,
    };

    const result = await addBooking(newBooking);
    if (result?.error) {
      setError(result.error);
      return;
    }

    if (onSuccess) onSuccess();

    setForm((prev) => ({
      ...prev,
      agenda: "",
      team: defaultTeam || "",
      department: defaultDepartment || "",
      roomId: defaultRoom || "",
      date: defaultDate || new Date(),
      startTime: defaultStartTime || null,
      endTime: defaultEndTime || null,
    }));
  };

  const teams = getTeamsForDepartment(form.department);

  return (
    <div className="card shadow-sm p-4 mb-4 border-0">
      <h4 className="mb-3 text-primary fw-bold">📌 Book a Meeting</h4>
      {error && <div className="alert alert-danger">{error}</div>}

      <form onSubmit={handleSubmit}>
        {/* Employee ID (auto-filled & disabled) */}
        <div className="mb-2">
          <input
            type="text"
            className="form-control"
            placeholder="Employee ID"
            name="employeeId"
            value={form.employeeId}
            disabled
          />
        </div>

        {/* Agenda */}
        <div className="mb-2">
          <input
            type="text"
            className="form-control"
            placeholder="Meeting Agenda"
            name="agenda"
            value={form.agenda}
            onChange={handleChange}
            disabled={submitting}
          />
        </div>

        <div className="row">
          <div className="col-md-6 mb-2">
            <label className="form-label">Wing</label>
            <select
              className="form-select"
              name="department"
              value={form.department}
              onChange={handleChange}
              disabled={submitting}
            >
              <option value="">Select A Wing</option>
              {Object.keys(DEPARTMENTS).map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </div>

          <div className="col-md-6 mb-2">
            <label className="form-label">Subwing</label>
            <select
              className="form-select"
              name="team"
              value={form.team}
              onChange={handleChange}
              disabled={!form.department || teams.length === 0 || submitting}
            >
              <option value="">
                {form.department ? "Select Subwing" : "Choose Wing first"}
              </option>
              {teams.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Room */}
        <div className="mb-2">
          <select
            className="form-select"
            name="roomId"
            value={form.roomId}
            onChange={handleChange}
            disabled={submitting}
          >
            <option value="">Select Room</option>
            {rooms.map((room) => (
              <option key={room.id} value={room.id}>
                {room.name} (Capacity: {room.capacity})
              </option>
            ))}
          </select>
        </div>

        {/* Date & Time */}
        <div className="row mb-3">
          <div className="col">
            <label className="form-label">Date</label>
            <Flatpickr
              className="form-control"
              value={form.date}
              options={{
                dateFormat: "Y-m-d",
                minDate: "today",
                disable: [(date) => date.getDay() === 5],
              }}
              onChange={([date]) =>
                date && setForm((prev) => ({ ...prev, date }))
              }
              disabled={submitting}
            />
          </div>
          <div className="col">
            <label className="form-label">Start Time</label>
            <Flatpickr
              className="form-control"
              value={form.startTime}
              options={{
                enableTime: true,
                noCalendar: true,
                dateFormat: "h:i K",
                time_24hr: false,
              }}
              onChange={handleStartChange}
              disabled={submitting}
            />
          </div>
          <div className="col">
            <label className="form-label">End Time</label>
            <Flatpickr
              className="form-control"
              value={form.endTime}
              options={{
                enableTime: true,
                noCalendar: true,
                dateFormat: "h:i K",
                time_24hr: false,
                minTime:
                  form.startTime != null
                    ? formatFlatpickrTime(form.startTime)
                    : "09:00 AM",
              }}
              onChange={handleEndChange}
              disabled={submitting}
            />
          </div>
        </div>

        {/* Submit */}
        <button
          type="submit"
          className="btn btn-primary w-100 d-flex justify-content-center align-items-center"
          disabled={submitting}
        >
          {submitting && (
            <span
              className="spinner-border spinner-border-sm me-2"
              role="status"
              aria-hidden="true"
            ></span>
          )}
          {submitting ? "Booking..." : "Book Meeting"}
        </button>
      </form>
    </div>
  );
}
