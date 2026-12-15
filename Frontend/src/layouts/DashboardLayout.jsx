
import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import qtrackLogo from "../assets/QTrack.png";

import {
  LayoutDashboard,
  Bot,
  CalendarDays,
  ClipboardList,
  Ticket,
  ListOrdered,
  Bell,
  User,
  History,
  Building2,
  Users,
  Stethoscope,
  LogOut,
  Menu,
  X,
  Siren,
  FileBarChart,
  UserPlus,
  CheckSquare,
} from "lucide-react";

import EmergencyAlert from "../components/EmergencyAlert";
import { useAuth } from "../context/AuthContext";

const NAV = {
  patient: [
    { to: "/patient", label: "Dashboard", icon: LayoutDashboard, end: true },
    { to: "/patient/ai-assistant", label: "AI Assistant", icon: Bot },
    { to: "/patient/form", label: "Patient Form", icon: ClipboardList },
    { to: "/patient/book", label: "Book Token", icon: Ticket },
    { to: "/patient/queue", label: "My Queue", icon: ListOrdered },
    { to: "/patient/notifications", label: "Notifications", icon: Bell },
    { to: "/patient/profile", label: "Profile", icon: User },
  ],

  doctor: [
    { to: "/doctor", label: "Dashboard", icon: LayoutDashboard, end: true },
    { to: "/doctor/EmergencyCases", label: "Emergency Cases", icon: Siren },
    { to: "/doctor/queue", label: "My Queue", icon: ListOrdered },
    { to: "/doctor/history", label: "History", icon: History },
    { to: "/doctor/leave", label: "Leave Management", icon: CalendarDays },
    { to: "/doctor/profile", label: "Profile", icon: Stethoscope },
  ],

  superadmin: [
    { to: "/superadmin", label: "Dashboard", icon: LayoutDashboard, end: true },
    { to: "/superadmin/doctors", label: "Manage Doctors", icon: Stethoscope },
    { to: "/superadmin/departments", label: "Manage Departments", icon: Building2 },
    { to: "/superadmin/receptionists", label: "Manage Receptionists", icon: UserPlus },
    { to: "/superadmin/leave-requests", label: "Leave Requests", icon: CheckSquare },
    { to: "/superadmin/reports", label: "Reports", icon: FileBarChart },
  ],

  receptionist: [
    { to: "/receptionist", label: "Dashboard", icon: LayoutDashboard, end: true },
    { to: "/receptionist/patients", label: "Patient Information", icon: Users },
    { to: "/receptionist/walk-in", label: "Walk-in Token", icon: Ticket },
    { to: "/receptionist/queue-list", label: "Queue Management", icon: ListOrdered },
    { to: "/receptionist/emergency", label: "Emergency Registration", icon: Siren },
    { to: "/receptionist/emergency-token", label: "Emergency Queue", icon: ClipboardList },
    { to: "/receptionist/reports", label: "Daily Reports", icon: FileBarChart },
  ],
};

const getInitials = (name = "") => {
  return name
    .trim()
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("");
};

const getRoleLabel = (role) => {
  const labels = {
    patient: "Patient Panel",
    doctor: "Doctor Panel",
    superadmin: "Super Admin Panel",
    receptionist: "Receptionist Panel",
  };

  return labels[role] || "Dashboard";
};

export default function DashboardLayout({ variant, children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [open, setOpen] = useState(false);

  const role = variant || user?.role || "patient";
  const items = NAV[role] || [];

  const displayName =
    user?.fullName ||
    user?.name ||
    user?.full_name ||
    user?.email ||
    "Account";

  const initials = getInitials(displayName) || "U";

  const profileRoutes = {
    patient: "/patient/profile",
    doctor: "/doctor/profile",
  };

  const handleLogout = async () => {
    setOpen(false);

    try {
      await logout();
      navigate("/login");
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  const sidebar = (
    <div className="flex h-full flex-col bg-white">

      {/* Logo */}
      <div className="flex flex-col items-start justify-center gap-1 border-b border-slate-200 px-4 py-3">
        <img
          src={qtrackLogo}
          alt="QTrack - Smart Queue Management"
          className="w-full max-h-16 object-contain object-left"
        />

        <p className="pl-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
          {getRoleLabel(role)}
        </p>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
        {items.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-blue-600 text-white shadow-sm"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`
              }
            >
              <Icon className="h-[18px] w-[18px] shrink-0" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* User and Logout */}
      <div className="border-t border-slate-200 p-3">
        <div className="mb-2 flex items-center gap-2.5 rounded-xl bg-slate-50 px-3 py-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-700">
            {initials}
          </span>

          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-slate-900">
              {displayName}
            </p>
            <p className="truncate text-[11px] text-slate-500">
              {user?.email}
            </p>
          </div>
        </div>

        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-red-50 hover:text-red-600"
        >
          <LogOut className="h-[18px] w-[18px]" />
          Logout
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50">

      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-slate-200 lg:block">
        {sidebar}
      </aside>

      <div className="lg:pl-64">

        {/* Header */}
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200 bg-white/90 px-4 backdrop-blur-xl lg:px-8">

          <button
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            onClick={() => setOpen(true)}
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>

          <p className="text-sm font-bold text-slate-900 lg:hidden">
            QTrack
          </p>

          <div className="ml-auto flex items-center gap-3">

            {role === "patient" && (
              <NavLink
                to="/patient/notifications"
                className={({ isActive }) =>
                  `rounded-lg p-2 hover:bg-slate-100 ${
                    isActive ? "text-blue-600" : "text-slate-500"
                  }`
                }
                aria-label="Notifications"
              >
                <Bell className="h-5 w-5" />
              </NavLink>
            )}

            {profileRoutes[role] && (
              <button
                onClick={() => navigate(profileRoutes[role])}
                className="flex items-center gap-2 rounded-full border border-slate-200 bg-white py-1 pl-1 pr-3 transition-colors hover:border-blue-300"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-600 text-[11px] font-bold text-white">
                  {initials}
                </span>

                <span className="hidden text-xs font-semibold text-slate-700 sm:block">
                  {displayName}
                </span>
              </button>
            )}

          </div>
        </header>

        {/* Page Content */}
        <main className="p-4 lg:p-8">
          {role === "doctor" && <EmergencyAlert />}
          {children || <Outlet />}
        </main>
      </div>

      {/* Mobile Sidebar */}
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">

          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => setOpen(false)}
          />

          <div className="absolute inset-y-0 left-0 w-72 shadow-xl">

            <button
              className="absolute right-3 top-4 z-10 rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              onClick={() => setOpen(false)}
              aria-label="Close menu"
            >
              <X className="h-5 w-5" />
            </button>

            {sidebar}
          </div>
        </div>
      )}
    </div>
  );
}
