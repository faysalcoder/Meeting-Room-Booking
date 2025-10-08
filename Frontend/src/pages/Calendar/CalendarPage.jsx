import React, { useState, useEffect } from "react";
import { Calendar, dateFnsLocalizer } from "react-big-calendar";
import {
  format,
  parse,
  startOfWeek,
  getDay,
  isSameDay,
  addHours,
  setHours,
  setMinutes,
} from "date-fns";
import { enUS } from "date-fns/locale";
import "react-big-calendar/lib/css/react-big-calendar.css";
import "bootstrap/dist/css/bootstrap.min.css";
import BookingForm from "../../components/BookingForm.jsx";
import { useBookings } from "../../hook/BookingsContext.jsx";
import rooms from "../../data/dummyRooms.js";

const locales = { "en-US": enUS };
const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek,
  getDay,
  locales,
});

export default function CalendarPage() {
  const { allBookings, addBooking } = useBookings();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [view, setView] = useState("month");
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [events, setEvents] = useState([]);

  // ✅ Improved date formatting helper
  function formatDateTimeString(dateTime) {
    if (!dateTime) return "N/A";
    const date = dateTime instanceof Date ? dateTime : new Date(dateTime);
    if (isNaN(date)) return "Invalid Date";
    return `${format(date, "MMM dd, yyyy - hh:mm a")}`;
  }

  const ROOM_COLORS = {
    1: "#4e73df",
    2: "#1cc88a",
    3: "#36b9cc",
    4: "#f6c23e",
    5: "#ff6b6b",
  };

  useEffect(() => {
    if (!allBookings || allBookings.length === 0) {
      setEvents([]);
      return;
    }
    const mappedEvents = allBookings.map((b) => ({
      ...b,
      start: b.start instanceof Date ? b.start : new Date(b.start),
      end: b.end instanceof Date ? b.end : new Date(b.end),
      title: b.title || "No Title",
      color: ROOM_COLORS[b.roomId] || "#888",
    }));
    setEvents(mappedEvents);
  }, [allBookings]);

  const eventStyleGetter = (event) => ({
    style: {
      backgroundColor: event.color,
      borderRadius: "6px",
      color: "#fff",
      border: "none",
      padding: "2px 5px",
      display: "block",
      fontSize: "0.8rem",
    },
  });

  const slotPropGetter = (date) => {
    const now = new Date();
    const day = date.getDay();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    if (day === 5)
      return {
        style: {
          backgroundColor: "#e0e0e0",
          color: "#999",
          pointerEvents: "none",
        },
      };
    if (date < today)
      return {
        style: {
          backgroundColor: "#f1f1f1",
          color: "#999",
          pointerEvents: "none",
        },
      };
    return {};
  };

  // ✅ Fix: Ensure valid Date objects before showing modal
  const handleSelectEvent = (event) => {
    setSelectedEvent({
      ...event,
      start: event.start instanceof Date ? event.start : new Date(event.start),
      end: event.end instanceof Date ? event.end : new Date(event.end),
    });
  };

  const handleSelectSlot = (slotInfo) => {
    const now = new Date();
    let start = new Date(slotInfo.start);
    let end = new Date(slotInfo.end);
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    if (start < today) {
      alert("⚠ Past booking is not allowed.");
      return;
    }
    if (start.getDay() === 5) {
      alert("⚠ Friday is a holiday.");
      return;
    }

    if (view === "month") {
      start = setHours(setMinutes(start, 0), 9);
      end = addHours(start, 1);
    }
    if ((view === "week" || view === "day") && end <= start) {
      alert("⚠ Please select a valid time range.");
      return;
    }

    setSelectedSlot({ start, end });
  };

  const handleCloseSlotModal = () => setSelectedSlot(null);
  const handleCloseEventModal = () => setSelectedEvent(null);

  const meetingsForDay = selectedSlot
    ? allBookings.filter((b) =>
        isSameDay(new Date(b.start), selectedSlot.start)
      )
    : [];

  const handleOverlayClick = (e, closeFunc) => {
    if (e.target === e.currentTarget) closeFunc();
  };

  // Group meetings by month
  const meetingsByMonth = events.reduce((acc, m) => {
    const monthYear = format(m.start, "MMMM yyyy");
    if (!acc[monthYear]) acc[monthYear] = [];
    acc[monthYear].push(m);
    return acc;
  }, {});

  const currentMonthYear = format(new Date(), "MMMM yyyy");

  // ✅ Custom event renderer for month view
  const CustomMonthEvent = ({ event }) => {
    const startTime = format(event.start, "hh:mm a");
    const endTime = format(event.end, "hh:mm a");
    return (
      <div
        style={{
          lineHeight: "1.3",
          fontSize: "0.8rem",
          flexDirection: "column",
          display: "flex",
        }}
      >
        <span>{event.title}</span>
        <span>
          {startTime} - {endTime}
        </span>
      </div>
    );
  };

  return (
    <div className="container my-5">
      <h2 className="text-center mb-4">📅 Schedule</h2>

      {/* Calendar */}
      <div className="card shadow-lg border-0">
        <div className="card-body p-3">
          <Calendar
            localizer={localizer}
            events={events}
            startAccessor="start"
            endAccessor="end"
            titleAccessor="title"
            date={currentDate}
            view={view}
            onNavigate={setCurrentDate}
            onView={setView}
            views={["month", "week", "day", "agenda"]}
            style={{ height: 650 }}
            step={30}
            timeslots={2}
            selectable
            onSelectEvent={handleSelectEvent}
            onSelectSlot={handleSelectSlot}
            eventPropGetter={eventStyleGetter}
            slotPropGetter={slotPropGetter}
            components={{
              month: {
                event: CustomMonthEvent, // 👈 Custom month event display
              },
            }}
          />
        </div>
      </div>

      {/* Event Modal */}
      {selectedEvent && (
        <div
          className="modal show fade d-block"
          tabIndex="-1"
          onClick={(e) => handleOverlayClick(e, handleCloseEventModal)}
        >
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 shadow-lg">
              <div
                className="modal-header"
                style={{ backgroundColor: selectedEvent.color, color: "#fff" }}
              >
                <h5 className="modal-title">{selectedEvent.title}</h5>
                <button
                  type="button"
                  className="btn-close btn-close-white"
                  onClick={handleCloseEventModal}
                ></button>
              </div>
              <div className="modal-body">
                <p>
                  <strong>Scheduler:</strong> {selectedEvent.name} |{" "}
                  <strong>ID:</strong> {selectedEvent.employee_id}
                </p>
                <p>
                  <strong>Title:</strong> {selectedEvent.title}
                </p>
                <p>
                  <strong>Subwing:</strong> {selectedEvent.team}
                </p>
                <p>
                  <strong>Wing:</strong> {selectedEvent.department}
                </p>
                <p>
                  <strong>Room:</strong>{" "}
                  {
                    rooms.find((r) => r?.id === parseInt(selectedEvent?.roomId))
                      ?.name
                  }
                </p>
                <p>
                  <strong>Start:</strong>{" "}
                  {formatDateTimeString(selectedEvent.start)}
                </p>
                <p>
                  <strong>End:</strong>{" "}
                  {formatDateTimeString(selectedEvent.end)}
                </p>
              </div>
              <div className="modal-footer">
                <button
                  className="btn btn-primary"
                  onClick={handleCloseEventModal}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Slot Modal */}
      {selectedSlot && (
        <div
          className="modal show fade d-block"
          tabIndex="-1"
          onClick={(e) => handleOverlayClick(e, handleCloseSlotModal)}
        >
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div className="modal-content border-0 shadow-lg">
              <div className="modal-header bg-success text-white">
                <h5 className="modal-title">
                  Book Meeting - {selectedSlot.start.toDateString()}
                </h5>
                <button
                  type="button"
                  className="btn-close btn-close-white"
                  onClick={handleCloseSlotModal}
                ></button>
              </div>
              <div className="modal-body">
                <BookingForm
                  onBook={(form) => {
                    addBooking({
                      ...form,
                      start: selectedSlot.start,
                      end: selectedSlot.end,
                      date: selectedSlot.start,
                    });
                    handleCloseSlotModal();
                  }}
                  defaultDate={selectedSlot.start}
                  defaultStartTime={selectedSlot.start}
                  defaultEndTime={selectedSlot.end}
                  onSuccess={handleCloseSlotModal}
                />
                <hr />
                <h6>Meetings for this day:</h6>
                {meetingsForDay.length > 0 ? (
                  <ul className="list-group">
                    {meetingsForDay.map((m) => (
                      <li key={m.id} className="list-group-item">
                        <strong>
                          {m.team} ({m.department})
                        </strong>{" "}
                        - {m.title} | {formatDateTimeString(m.start)} -{" "}
                        {formatDateTimeString(m.end)} | Room {m.roomId}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p>No meetings scheduled for this day.</p>
                )}
              </div>
              <div className="modal-footer">
                <button
                  className="btn btn-success"
                  onClick={handleCloseSlotModal}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* All Meetings Accordion */}
      <div className="card shadow-lg border-0 mt-4">
        <div className="card-body">
          <h5 className="mb-3">📋 All Meetings</h5>
          <div className="accordion" id="meetingsAccordion">
            {Object.keys(meetingsByMonth).length > 0 ? (
              Object.keys(meetingsByMonth).map((monthYear, index) => (
                <div className="accordion-item" key={monthYear}>
                  <h2 className="accordion-header" id={`heading-${index}`}>
                    <button
                      className={`accordion-button ${
                        monthYear !== currentMonthYear ? "collapsed" : ""
                      }`}
                      type="button"
                      data-bs-toggle="collapse"
                      data-bs-target={`#collapse-${index}`}
                      aria-expanded={
                        monthYear === currentMonthYear ? "true" : "false"
                      }
                      aria-controls={`collapse-${index}`}
                    >
                      {monthYear}
                    </button>
                  </h2>
                  <div
                    id={`collapse-${index}`}
                    className={`accordion-collapse collapse ${
                      monthYear === currentMonthYear ? "show" : ""
                    }`}
                    aria-labelledby={`heading-${index}`}
                    data-bs-parent="#meetingsAccordion"
                  >
                    <div className="accordion-body p-0">
                      <ul className="list-group list-group-flush">
                        {meetingsByMonth[monthYear].map((m) => (
                          <li key={m.id} className="list-group-item">
                            <strong>
                              {m.team} ({m.department})
                            </strong>{" "}
                            - {m.title} | {formatDateTimeString(m.start)} -{" "}
                            {formatDateTimeString(m.end)} |{" "}
                            {
                              rooms.find((r) => r?.id === parseInt(m.roomId))
                                ?.name
                            }
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <p>No meetings scheduled yet.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
