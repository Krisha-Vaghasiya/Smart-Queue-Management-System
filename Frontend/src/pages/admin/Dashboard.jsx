
import { useEffect, useState } from "react";
import {
  Ticket,
  Clock,
  Stethoscope,
  CheckCircle2,
  XCircle,
  UserPlus,
  Building2,
  ArrowRight,
  Users,
  AlarmClock,
  UserX,
} from "lucide-react";

import { Link } from "react-router-dom";
import { listTokens } from "../../services/tokenService";
import { listDepartments } from "../../services/departmentService";
import { todayISO, formatDate } from "../../utils/qtrack";

const quickLinks = [
  {
    to: "/superadmin/doctors",
    label: "Manage Doctors",
    icon: Stethoscope,
  },
  {
    to: "/superadmin/departments",
    label: "Manage Departments",
    icon: Building2,
  },
  
  {
    to: "/superadmin/receptionists",
    label: "Manage Receptionists",
    icon: Users,
  },
];

function StatCard({ icon: Icon, label, value, color = "blue" }) {
  const colors = {
    blue: "bg-blue-50 text-blue-600",
    amber: "bg-amber-50 text-amber-600",
    green: "bg-green-50 text-green-600",
    red: "bg-red-50 text-red-600",
    gray: "bg-gray-100 text-gray-600",
  };

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-4">
      <div
        className={`mb-3 flex h-10 w-10 items-center justify-center rounded-xl ${colors[color]}`}
      >
        <Icon size={20} />
      </div>

      <p className="text-sm text-gray-500">{label}</p>
      <p className="mt-1 text-2xl font-bold text-gray-900">{value}</p>
    </div>
  );
}

function StatusBadge({ status }) {
  const styles = {
    waiting: "bg-amber-50 text-amber-700",
    in_progress: "bg-blue-50 text-blue-700",
    completed: "bg-green-50 text-green-700",
    cancelled: "bg-gray-100 text-gray-600",
    missed: "bg-red-50 text-red-700",
  };

  const labels = {
    waiting: "Waiting",
    in_progress: "In Progress",
    completed: "Completed",
    cancelled: "Cancelled",
    missed: "Missed Turn",
  };

  return (
    <span
      className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
        styles[status] || styles.waiting
      }`}
    >
      {labels[status] || status}
    </span>
  );
}

export default function AdminDashboard() {
  const [tokens, setTokens] = useState([]);
  const [recent, setRecent] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const today = todayISO();

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        setLoading(true);
        setError("");

        const [todayResult, recentResult, departmentResult] =
          await Promise.all([
            listTokens({ date: today }),
            listTokens({}),
            listDepartments(),
          ]);

        setTokens(Array.isArray(todayResult) ? todayResult : []);

        setRecent(
          (Array.isArray(recentResult) ? recentResult : []).slice(0, 6)
        );

        setDepartments(
          Array.isArray(departmentResult) ? departmentResult : []
        );
      } catch (err) {
        console.error("Super Admin dashboard loading error:", err);
        setError("Unable to load dashboard data. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    loadDashboard();
  }, [today]);

  const count = (status) =>
    tokens.filter((token) => token.status === status).length;

  const byDept = departments.map((department) => {
    const departmentTokens = tokens.filter(
      (token) =>
        String(token.departmentId?._id || token.departmentId) ===
        String(department._id || department.id)
    );

    return {
      ...department,
      total: departmentTokens.length,
      waiting: departmentTokens.filter(
        (token) => token.status === "waiting"
      ).length,
      completed: departmentTokens.filter(
        (token) => token.status === "completed"
      ).length,
    };
  });

  const getPatientName = (token) =>
    token.patientId?.fullName || token.patientName || "Patient";

  const getDoctorName = (token) =>
    token.doctorId?.name || token.doctorName || "Doctor";

  const getDepartmentName = (token) =>
    token.departmentId?.name || "Department";

  return (
    <div className="space-y-6">
      {/* Dashboard heading */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Super Admin Dashboard
        </h1>

        <p className="mt-1 text-sm text-gray-500">
          Hospital overview for {formatDate(today)}
        </p>
      </div>

      {/* Error message */}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Hospital statistics */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          icon={Ticket}
          label="Total Tokens"
          value={loading ? "—" : tokens.length}
        />

        <StatCard
          icon={Clock}
          label="Waiting"
          value={loading ? "—" : count("waiting")}
          color="amber"
        />

        <StatCard
          icon={Stethoscope}
          label="In Progress"
          value={loading ? "—" : count("in_progress")}
        />

        <StatCard
          icon={CheckCircle2}
          label="Completed"
          value={loading ? "—" : count("completed")}
          color="green"
        />

        <StatCard
          icon={XCircle}
          label="Cancelled"
          value={loading ? "—" : count("cancelled")}
          color="gray"
        />

        <StatCard
          icon={Ticket}
          label="Emergency"
          value={
            loading
              ? "—"
              : tokens.filter((token) => token.priority === "emergency").length
          }
          color="red"
        />

        <StatCard
          icon={AlarmClock}
          label="Late (preserved)"
          value={
            loading
              ? "—"
              : tokens.filter(
                  (token) => token.arrivalStatus === "late_preserved"
                ).length
          }
          color="amber"
        />

        <StatCard
          icon={UserX}
          label="Missed Turn"
          value={loading ? "—" : count("missed")}
          color="red"
        />
      </div>

      {/* Super Admin quick links */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {quickLinks.map((item) => {
          const Icon = item.icon;

          return (
            <Link
              key={item.to}
              to={item.to}
              className="group flex items-center gap-3 rounded-2xl border border-gray-200 bg-white px-4 py-4 transition hover:border-blue-300"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <Icon size={19} />
              </span>

              <span className="text-sm font-semibold text-gray-800">
                {item.label}
              </span>

              <ArrowRight
                size={17}
                className="ml-auto text-gray-400 transition group-hover:translate-x-1"
              />
            </Link>
          );
        })}
      </div>

      {/* Department-wise statistics */}
      <section className="rounded-2xl border border-gray-200 bg-white">
        <div className="border-b border-gray-200 px-5 py-4">
          <h2 className="font-bold text-gray-900">
            Department-wise patients
          </h2>
        </div>

        <div className="divide-y divide-gray-100">
          {byDept.length === 0 && (
            <p className="px-5 py-8 text-center text-sm text-gray-500">
              {loading ? "Loading departments..." : "No departments yet."}
            </p>
          )}

          {byDept.map((department) => (
            <div
              key={department._id || department.id}
              className="flex flex-wrap items-center justify-between gap-3 px-5 py-3"
            >
              <div>
                <p className="text-sm font-semibold text-gray-900">
                  {department.name}
                </p>

                <p className="text-xs text-gray-500">
                  {department.location || "Hospital block"}
                </p>
              </div>

              <div className="flex gap-3 text-xs">
                <span>
                  Total <strong>{department.total}</strong>
                </span>

                <span className="text-amber-600">
                  Waiting <strong>{department.waiting}</strong>
                </span>

                <span className="text-green-600">
                  Done <strong>{department.completed}</strong>
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Recent appointments */}
      <section className="rounded-2xl border border-gray-200 bg-white">
        <div className="border-b border-gray-200 px-5 py-4">
          <h2 className="font-bold text-gray-900">
            Recent appointments
          </h2>
        </div>

        <div className="divide-y divide-gray-100">
          {recent.length === 0 && (
            <p className="px-5 py-8 text-center text-sm text-gray-500">
              {loading ? "Loading appointments..." : "No appointments yet."}
            </p>
          )}

          {recent.map((token) => (
            <div
              key={token._id || token.id}
              className="flex items-center justify-between gap-3 px-5 py-3"
            >
              <div className="min-w-0">
                <p className="text-sm font-semibold text-gray-900">
                  <span className="text-blue-600">{token.tokenId}</span>
                  {" · "}
                  {getPatientName(token)}
                </p>

                <p className="truncate text-xs text-gray-500">
                  {getDoctorName(token)} · {getDepartmentName(token)} ·{" "}
                  {formatDate(token.appointmentDate)}
                </p>
              </div>

              <StatusBadge status={token.status} />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
