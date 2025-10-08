import React, { useState } from "react";
import { useBookings } from "../hook/BookingsContext.jsx";
import rooms from "../data/dummyRooms.js";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { useDateTimeFormat } from "../hook/useDateTimeFormat.js";

const monthNames = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export default function Reports() {
  const { allBookings } = useBookings();
  const { formatDateTime } = useDateTimeFormat();

  // ✅ Set defaults to current month/year
  const now = new Date();
  const [month, setMonth] = useState(monthNames[now.getMonth()]);
  const [year, setYear] = useState(now.getFullYear().toString());

  const filteredBookings = (allBookings || []).filter((b) => {
    const date = new Date(b.start);
    const matchMonth =
      month && month !== "All" ? monthNames[date.getMonth()] === month : true;
    const matchYear =
      year && year !== "All" ? date.getFullYear() === parseInt(year) : true;
    return matchMonth && matchYear;
  });

  const getRoomName = (id) => {
    const room = rooms.find((r) => r.id === parseInt(id));
    return room ? room.name : `Room ${id}`;
  };

  const generatePDF = () => {
    const doc = new jsPDF();
    const titleMonth = month || "All Months";
    const titleYear = year || "All Years";

    doc.setFontSize(18);
    doc.text(`Meeting Report - ${titleMonth} ${titleYear}`, 14, 22);

    autoTable(doc, {
      startY: 30,
      head: [["ID", "Agenda", "Team", "Department", "Room", "Start", "End"]],
      body: filteredBookings.map((b) => [
        b.id,
        b.agenda,
        b.team,
        b.department,
        getRoomName(b.roomId),
        formatDateTime(b.start),
        formatDateTime(b.end),
      ]),
      styles: { fontSize: 10 },
      headStyles: { fillColor: [52, 152, 219], textColor: 255 },
    });

    doc.save(`Meeting_Report_${titleMonth}_${titleYear}.pdf`);
  };

  return (
    <div className="container my-5">
      <h2 className="mb-4">📊 Monthly Meeting Reports</h2>

      {/* Filters */}
      <div className="row mb-3">
        <div className="col-md-3">
          <label className="form-label">Month</label>
          <select
            className="form-select"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
          >
            <option value="All">All</option>
            {monthNames.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>
        <div className="col-md-3">
          <label className="form-label">Year</label>
          <select
            className="form-select"
            value={year}
            onChange={(e) => setYear(e.target.value)}
          >
            <option value="All">All</option>
            {[...Array(5)].map((_, i) => {
              const y = new Date().getFullYear() - i;
              return (
                <option key={y} value={y}>
                  {y}
                </option>
              );
            })}
          </select>
        </div>
        <div className="col-md-3 d-flex align-items-end">
          <button className="btn btn-primary w-100" onClick={generatePDF}>
            📥 Download PDF
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="table-responsive">
        <table className="table table-bordered table-hover">
          <thead className="table-primary">
            <tr>
              <th>ID</th>
              <th>Agenda</th>
              <th>Subwing</th>
              <th>Wing</th>
              <th>Room</th>
              <th>Start</th>
              <th>End</th>
            </tr>
          </thead>
          <tbody>
            {filteredBookings.length > 0 ? (
              filteredBookings.map((b) => (
                <tr key={b.id}>
                  <td>{b.id}</td>
                  <td>{b.title}</td>
                  <td>{b.team}</td>
                  <td>{b.department}</td>
                  <td>{getRoomName(b.roomId)}</td>
                  <td>{formatDateTime(b.start)}</td>
                  <td>{formatDateTime(b.end)}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={7} className="text-center">
                  No meetings found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
