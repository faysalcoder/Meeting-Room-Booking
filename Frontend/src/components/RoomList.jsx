import React, { useState } from "react";
import rooms from "../data/dummyRooms.js";
import { FaUsers, FaChair, FaProjectDiagram, FaEye } from "react-icons/fa";
import "bootstrap/dist/css/bootstrap.min.css";
import BookingForm from "../components/BookingForm.jsx"; // your booking form
import useBookings from "../hook/useBookings.jsx";

function RoomList() {
  const { addBooking } = useBookings();
  const [selectedRoom, setSelectedRoom] = useState(null); // for preview modal
  const [selectedRoomForBooking, setSelectedRoomForBooking] = useState(null); // for booking modal

  const handleBookMeeting = (room) => {
    setSelectedRoomForBooking(room); // open booking modal with preselected room
  };

  return (
    <div>
      <h3 className="mb-5 text-center fw-bold text-primary">
        🏢 Available Meeting Rooms
      </h3>

      <div className="container">
        <div className="row">
          {rooms.map((room) => (
            <div key={room.id} className="col-md-3 mb-4">
              <div className="card h-100 shadow-sm room-card position-relative">
                {room.image && (
                  <div className="position-relative">
                    <img
                      src={room.image}
                      className="card-img-top"
                      alt={room.name}
                      style={{ height: "200px", objectFit: "cover" }}
                    />
                    <button
                      className="btn btn-light position-absolute top-0 end-0 m-2 shadow-sm"
                      style={{ borderRadius: "50%" }}
                      onClick={() => setSelectedRoom(room)}
                    >
                      <FaEye />
                    </button>
                  </div>
                )}
                <div className="card-body d-flex flex-column">
                  <h5 className="card-title fw-bold">{room.name}</h5>
                  <p className="card-text mb-1">
                    <FaUsers className="me-2 text-primary" />
                    Capacity: {room.capacity}
                  </p>
                  <p className="card-text mb-1">
                    <FaChair className="me-2 text-success" />
                    Sitting Style: {room.sittingStyle}
                  </p>
                  <p className="card-text mb-3">
                    <FaProjectDiagram className="me-2 text-warning" />
                    Presentation: {room.hasPresentation ? "Yes" : "No"}
                  </p>
                  <button
                    className="btn btn-outline-primary mt-auto shadow-sm"
                    onClick={() => handleBookMeeting(room)}
                  >
                    Book a Meeting
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Preview Modal */}
      {selectedRoom && (
        <div
          className="modal fade show d-block"
          tabIndex="-1"
          style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
        >
          <div className="modal-dialog modal-lg modal-dialog-centered">
            <div className="modal-content border-0 shadow-lg">
              <div className="modal-header bg-primary text-white">
                <h5 className="modal-title fw-bold">{selectedRoom.name}</h5>
                <button
                  type="button"
                  className="btn-close btn-close-white"
                  onClick={() => setSelectedRoom(null)}
                ></button>
              </div>
              <div className="modal-body">
                {selectedRoom.image && (
                  <img
                    src={selectedRoom.image}
                    alt={selectedRoom.name}
                    className="img-fluid rounded mb-3"
                  />
                )}
                <p className="mb-1">
                  <FaUsers className="me-2 text-primary" />
                  Capacity: {selectedRoom.capacity}
                </p>
                <p className="mb-1">
                  <FaChair className="me-2 text-success" />
                  Sitting Style: {selectedRoom.sittingStyle}
                </p>
                <p className="mb-2">
                  <FaProjectDiagram className="me-2 text-warning" />
                  Presentation System:{" "}
                  {selectedRoom.hasPresentation ? "Yes" : "No"}
                </p>
                {selectedRoom.description && <p>{selectedRoom.description}</p>}
              </div>
              <div className="modal-footer">
                <button
                  className="btn btn-primary shadow-sm"
                  onClick={() => setSelectedRoom(null)}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Booking Modal */}
      {selectedRoomForBooking && (
        <div
          className="modal fade show d-block"
          tabIndex="-1"
          style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
        >
          <div className="modal-dialog modal-lg modal-dialog-centered">
            <div className="modal-content border-0 shadow-lg">
              <div className="modal-header bg-success text-white">
                <h5 className="modal-title">
                  Book Meeting - {selectedRoomForBooking.name}
                </h5>
                <button
                  type="button"
                  className="btn-close btn-close-white"
                  onClick={() => setSelectedRoomForBooking(null)}
                ></button>
              </div>
              <div className="modal-body">
                <BookingForm
                  onBook={(form) => {
                    addBooking({
                      ...form,
                      roomId: selectedRoomForBooking.id, // preselected room
                      start: new Date(`${form.date}T${form.startTime}`),
                      end: new Date(`${form.date}T${form.endTime}`),
                    });
                    setSelectedRoomForBooking(null);
                  }}
                  defaultRoom={selectedRoomForBooking.id} // pass as prop to BookingForm
                  defaultDate={new Date()}
                  onSuccess={() => setSelectedRoomForBooking(null)}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default RoomList;
