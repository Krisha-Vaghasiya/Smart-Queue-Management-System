
import React from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import { AuthProvider, useAuth } from "./context/AuthContext";

import Landing from "./pages/public/Landing";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";

import DashboardLayout from "./layouts/DashboardLayout";

// Patient pages
import PatientDashboard from "./pages/patient/PatientDashboard";
import PatientForm from "./pages/patient/PatientForm";
import BookToken from "./pages/patient/BookToken";
import PatientQueue from "./pages/patient/PatientQueue";
import PatientNotifications from "./pages/patient/PatientNotifications";
import Profile from "./pages/patient/Profile";
import AiAssistant from "./components/AiAssistant";

// Existing Admin pages (reused for Super Admin / Receptionist)
import AdminDashboard from "./pages/admin/Dashboard";
import Emergency from "./pages/admin/Emergency";
import EmergencyQueue from "./pages/admin/EmergencyQueue";
import WalkInToken from "./pages/admin/WalkInToken";
import QueueList from "./pages/admin/QueueList";
import ManageDoctors from "./pages/admin/ManageDoctors";
import ManageDepartments from "./pages/admin/ManageDepartments";
import PatientInformation from "./pages/admin/PatientInformation";

// Doctor pages
import DoctorDashboard from "./pages/doctor/DoctorDashboard";
import DoctorQueue from "./pages/doctor/DoctorQueue";
import DoctorHistory from "./pages/doctor/DoctorHistory";
import DoctorEmergency from "./pages/doctor/EmergencyCases";
import DoctorProfile from "./pages/doctor/DoctorProfile";
import DoctorLeave from "./pages/doctor/DoctorLeave";

import ManageReceptionists from "./pages/superadmin/ManageReceptionists";
import ReceptionistDashboard from "./pages/admin/ReceptionistDashboard";
import LeaveRequests from "./pages/superadmin/LeaveRequests";
import Reports from "./pages/superadmin/Reports";
import ReceptionistReports from "./pages/admin/ReceptionistReports";

// Protect dashboard routes
function ProtectedRoute({ children, allowedRoles }) {
  const { user, isAuthenticated, isLoadingAuth } = useAuth();

  if (isLoadingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-gray-500">Checking authentication...</p>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return children;
}

function AppRoutes() {
  return (
    <Routes>
      {/* Public pages */}
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />

      {/* ================= PATIENT ROUTES ================= */}

      <Route
        path="/patient"
        element={
          <ProtectedRoute allowedRoles={["patient"]}>
            <DashboardLayout variant="patient">
              <PatientDashboard />
            </DashboardLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/patient/form"
        element={
          <ProtectedRoute allowedRoles={["patient"]}>
            <DashboardLayout variant="patient">
              <PatientForm />
            </DashboardLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/patient/book"
        element={
          <ProtectedRoute allowedRoles={["patient"]}>
            <DashboardLayout variant="patient">
              <BookToken />
            </DashboardLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/patient/queue"
        element={
          <ProtectedRoute allowedRoles={["patient"]}>
            <DashboardLayout variant="patient">
              <PatientQueue />
            </DashboardLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/patient/notifications"
        element={
          <ProtectedRoute allowedRoles={["patient"]}>
            <DashboardLayout variant="patient">
              <PatientNotifications />
            </DashboardLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/patient/ai-assistant"
        element={
          <ProtectedRoute allowedRoles={["patient"]}>
            <DashboardLayout variant="patient">
              <AiAssistant />
            </DashboardLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/patient/profile"
        element={
          <ProtectedRoute allowedRoles={["patient"]}>
            <DashboardLayout variant="patient">
              <Profile />
            </DashboardLayout>
          </ProtectedRoute>
        }
      />

      {/* ================= SUPER ADMIN ROUTES ================= */}

      <Route
        path="/superadmin"
        element={
          <ProtectedRoute allowedRoles={["superadmin"]}>
            <DashboardLayout variant="superadmin">
              <AdminDashboard />
            </DashboardLayout>
          </ProtectedRoute>
        }
      />

      {/* Manage doctors */}
      <Route
        path="/superadmin/doctors"
        element={
          <ProtectedRoute allowedRoles={["superadmin"]}>
            <DashboardLayout variant="superadmin">
              <ManageDoctors />
            </DashboardLayout>
          </ProtectedRoute>
        }
      />

      {/* Manage departments */}
      <Route
        path="/superadmin/departments"
        element={
          <ProtectedRoute allowedRoles={["superadmin"]}>
            <DashboardLayout variant="superadmin">
              <ManageDepartments />
            </DashboardLayout>
          </ProtectedRoute>
        }
      />

      

      {/* ================= RECEPTIONIST ROUTES ================= */}

      <Route
        path="/receptionist"
        element={
          <ProtectedRoute allowedRoles={["receptionist"]}>
            <DashboardLayout variant="receptionist">
              <ReceptionistDashboard />
            </DashboardLayout>
          </ProtectedRoute>
        }
      />

      {/* Patient information */}
      <Route
        path="/receptionist/patients"
        element={
          <ProtectedRoute allowedRoles={["receptionist"]}>
            <DashboardLayout variant="receptionist">
              <PatientInformation />
            </DashboardLayout>
          </ProtectedRoute>
        }
      />

      {/* Emergency registration */}
      <Route
        path="/receptionist/emergency"
        element={
          <ProtectedRoute allowedRoles={["receptionist"]}>
            <DashboardLayout variant="receptionist">
              <Emergency />
            </DashboardLayout>
          </ProtectedRoute>
        }
      />

      {/* Emergency queue */}
      <Route
        path="/receptionist/emergency-token"
        element={
          <ProtectedRoute allowedRoles={["receptionist"]}>
            <DashboardLayout variant="receptionist">
              <EmergencyQueue />
            </DashboardLayout>
          </ProtectedRoute>
        }
      />

      {/* Walk-in token */}
      <Route
        path="/receptionist/walk-in"
        element={
          <ProtectedRoute allowedRoles={["receptionist"]}>
            <DashboardLayout variant="receptionist">
              <WalkInToken />
            </DashboardLayout>
          </ProtectedRoute>
        }
      />

      {/* Manage queues */}
      <Route
        path="/receptionist/queue-list"
        element={
          <ProtectedRoute allowedRoles={["receptionist"]}>
            <DashboardLayout variant="receptionist">
              <QueueList />
            </DashboardLayout>
          </ProtectedRoute>
        }
      />

      {/* ================= DOCTOR ROUTES ================= */}

      <Route
        path="/doctor"
        element={
          <ProtectedRoute allowedRoles={["doctor"]}>
            <DashboardLayout variant="doctor">
              <DoctorDashboard />
            </DashboardLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/doctor/EmergencyCases"
        element={
          <ProtectedRoute allowedRoles={["doctor"]}>
            <DashboardLayout variant="doctor">
              <DoctorEmergency />
            </DashboardLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/doctor/queue"
        element={
          <ProtectedRoute allowedRoles={["doctor"]}>
            <DashboardLayout variant="doctor">
              <DoctorQueue />
            </DashboardLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/doctor/history"
        element={
          <ProtectedRoute allowedRoles={["doctor"]}>
            <DashboardLayout variant="doctor">
              <DoctorHistory />
            </DashboardLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/doctor/leave"
        element={
          <ProtectedRoute allowedRoles={["doctor"]}>
            <DashboardLayout variant="doctor">
              <DoctorLeave />
            </DashboardLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/doctor/profile"
        element={
          <ProtectedRoute allowedRoles={["doctor"]}>
            <DashboardLayout variant="doctor">
              <DoctorProfile />
            </DashboardLayout>
          </ProtectedRoute>
        }
      />

      {/* Manage receptionists */}
<Route
  path="/superadmin/receptionists"
  element={
    <ProtectedRoute allowedRoles={["superadmin"]}>
      <DashboardLayout variant="superadmin">
        <ManageReceptionists />
      </DashboardLayout>
    </ProtectedRoute>
  }
/>
{/* Super Admin Leave Requests */}
<Route
  path="/superadmin/leave-requests"
  element={
    <ProtectedRoute allowedRoles={["superadmin"]}>
      <DashboardLayout variant="superadmin">
        <LeaveRequests />
      </DashboardLayout>
    </ProtectedRoute>
  }
/>

<Route
  path="/superadmin/reports"
  element={
    <ProtectedRoute allowedRoles={["superadmin"]}>
      <DashboardLayout variant="superadmin">
        <Reports />
      </DashboardLayout>
    </ProtectedRoute>
  }
/>

{/* Receptionist Daily Reports */}
<Route
  path="/receptionist/reports"
  element={
    <ProtectedRoute allowedRoles={["receptionist"]}>
      <DashboardLayout variant="receptionist">
        <ReceptionistReports />
      </DashboardLayout>
    </ProtectedRoute>
  }
/>

      {/* Unknown routes */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
