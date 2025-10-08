import RoomList from "../components/RoomList.jsx";
import BookingForm from "../components/BookingForm.jsx";
import CalendarPage from "./Calendar/CalendarPage.jsx";

// import useBookings from "../hook/useBookings.jsx";

export default function Dashboard() {
  // const { addBooking } = useBookings();
  return (
    <div className="container my-4">
      <div className="row mb-4">
        <div className="col-md-12 mb-3">
          <RoomList />
        </div>
        {/* <div className="col-md-6 mb-3">
          <BookingForm onBook={addBooking} />
        </div> */}
      </div>
      <div className="row">
        <div className="col-12">
          <CalendarPage />
        </div>
      </div>
    </div>
  );
}
