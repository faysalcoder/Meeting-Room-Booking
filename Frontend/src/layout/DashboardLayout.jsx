import React, { useEffect, useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../hook/AuthContext.jsx";
import { useBookings } from "../hook/BookingsContext.jsx";
import logo from "../assets/Swiss-Logo.webp";

export default function DashboardLayout() {
  const { authUser, logout } = useAuth();
  const navigate = useNavigate();
  const { activeUsers } = useBookings();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [userRole, setUserRole] = useState(null); // 0 = HOD, 1 = Admin, 2 = User
  const [employeeId, setEmployeeId] = useState(null);

  // ✅ Employee IDs who can be Admin or HOD if their roles match
  const adminEmployeeIds = [10173, 10031, 10029, 10001, 10002];
  const hodEmployeeIds = [10200, 10199, 10180]; // example HOD IDs – customize as needed

  useEffect(() => {
    const storedEmployeeId = Number(localStorage.getItem("employee_id"));
    setEmployeeId(storedEmployeeId);

    if (!storedEmployeeId || activeUsers.length === 0) return;

    // Find the current user in activeUsers
    const currentUser = activeUsers.find(
      (u) => Number(u.employee_id) === storedEmployeeId
    );

    if (!currentUser) {
      setUserRole(null);
      return;
    }

    // Determine role from the system (activeUsers)
    const role = Number(currentUser.role); // 0,1,2
    let finalRole = role;

    // ✅ Safety check for combined conditions
    if (role === 1 && adminEmployeeIds.includes(storedEmployeeId)) {
      finalRole = 1; // Admin
    } else if (role === 0 && hodEmployeeIds.includes(storedEmployeeId)) {
      finalRole = 0; // HOD
    } else if (role === 2) {
      finalRole = 2; // Normal User
    }

    setUserRole(finalRole);
  }, [activeUsers]);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const toggleSidebar = () => setSidebarOpen(!sidebarOpen);

  // ✅ Back to SOP link depends on role
  const getSopLink = () => {
    if (userRole === 0) return "https://sop.swish.global/index.php"; // HOD
    if (userRole === 1) return "https://sop.swish.global/admin/index.php"; // Admin
    return "https://sop.swish.global/forms/index.php"; // Normal user
  };

  return (
    <div className="dashboard-layout">
      {/* Sidebar */}
      <div
        className={`sidebar d-flex flex-column text-white p-3 ${
          sidebarOpen ? "open" : ""
        }`}
      >
        <a href={getSopLink()} style={{ margin: "0 auto" }}>
          ⬅ Back to SOP
        </a>

        <img
          style={{
            height: "30px",
            width: "150px",
            margin: "20px auto 30px auto",
          }}
          src={logo}
          alt="Logo"
        />

        <h3 className="text-center mb-4">🗓️ Meeting</h3>

        <ul className="nav nav-pills flex-column mb-auto">
          {/* Common for All Users */}
          <li className="nav-item mb-2">
            <NavLink
              to="/dashboard"
              className={({ isActive }) =>
                `nav-link ${
                  isActive ? "active bg-white text-primary" : "text-white"
                }`
              }
            >
              📝 Book Meeting Rooms
            </NavLink>
          </li>

          <li className="nav-item mb-2">
            <NavLink
              to="/calendar"
              className={({ isActive }) =>
                `nav-link ${
                  isActive ? "active bg-white text-primary" : "text-white"
                }`
              }
            >
              📅 Calendar
            </NavLink>
          </li>

          {/* ✅ HOD Exclusive Links */}
          {userRole === 0 && (
            <>
              <li className="nav-item mb-2">
                <NavLink
                  to="/hod-approvals"
                  className={({ isActive }) =>
                    `nav-link ${
                      isActive ? "active bg-white text-primary" : "text-white"
                    }`
                  }
                >
                  🧾 HOD Approvals
                </NavLink>
              </li>
              <li className="nav-item mb-2">
                <NavLink
                  to="/hod-reports"
                  className={({ isActive }) =>
                    `nav-link ${
                      isActive ? "active bg-white text-primary" : "text-white"
                    }`
                  }
                >
                  📊 HOD Reports
                </NavLink>
              </li>
            </>
          )}

          {/* ✅ Admin Exclusive Links */}
          {userRole === 1 && (
            <>
              <li className="nav-item mb-2">
                <NavLink
                  to="/manage-meetings"
                  className={({ isActive }) =>
                    `nav-link ${
                      isActive ? "active bg-white text-primary" : "text-white"
                    }`
                  }
                >
                  ⚙ Manage Meetings
                </NavLink>
              </li>

              <li className="nav-item mb-2">
                <NavLink
                  to="/reports"
                  className={({ isActive }) =>
                    `nav-link ${
                      isActive ? "active bg-white text-primary" : "text-white"
                    }`
                  }
                >
                  📊 Reports
                </NavLink>
              </li>
            </>
          )}

          {/* ✅ User (role 2) gets no extra links */}
        </ul>
      </div>

      {/* Mobile Hamburger */}
      <button
        className="btn btn-primary d-md-none hamburger-btn"
        onClick={toggleSidebar}
      >
        ☰
      </button>

      {/* Overlay for mobile */}
      {sidebarOpen && <div className="overlay" onClick={toggleSidebar}></div>}

      {/* Main Content */}
      <div className="main-content p-4">
        <Outlet />
      </div>

      {/* Styles */}
      <style>{`
        .dashboard-layout {
          display: flex;
          min-height: 100vh;
          background: #f5f7fa;
        }

        .sidebar {
          width: 250px;
          background: #272625;
          position: fixed;
          top: 0;
          left: 0;
          bottom: 0;
          display: flex;
          flex-direction: column;
          z-index: 1000;
          padding: 1rem;
        }

        .main-content {
          margin-left: 250px;
          width: calc(100% - 250px);
          overflow-y: auto;
          min-height: 100vh;
          padding: 1rem;
        }

        @media (max-width: 768px) {
          .sidebar {
            transform: translateX(-100%);
            transition: transform 0.3s ease;
            z-index: 1050;
          }
          .sidebar.open {
            transform: translateX(0);
          }
          .hamburger-btn {
            position: fixed;
            top: 10px;
            left: 10px;
            z-index: 1100;
          }
          .overlay {
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0,0,0,0.5);
            z-index: 1040;
          }
          .main-content {
            margin-left: 0;
            width: 100%;
          }
        }
      `}</style>
    </div>
  );
}
