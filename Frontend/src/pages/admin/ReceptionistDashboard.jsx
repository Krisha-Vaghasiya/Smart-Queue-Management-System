import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
  Ticket,
  Clock,
  Stethoscope,
  CheckCircle2,
  XCircle,
  ArrowRight,
  Users,
  Siren,
  AlarmClock,
  UserX,
  ClipboardList,
  RefreshCw,
} from "lucide-react";

import { listTokens } from "../../services/tokenService";
import { listDepartments } from "../../services/departmentService";
import { board } from "../../services/emergencyService";

import { todayISO, formatDate } from "../../utils/qtrack";

// Receptionist quick links
const quickLinks = [
  {
    to: "/receptionist/patients",
    label: "Patient Information",
    icon: Users,
  },
  {
    to: "/receptionist/walk-in",
    label: "Walk-in Token",
    icon: Ticket,
  },
  {
    to: "/receptionist/queue-list",
    label: "Queue Management",
    icon: ClipboardList,
  },
  {
    to: "/receptionist/emergency",
    label: "Emergency Registration",
    icon: Siren,
  },
  {
    to: "/receptionist/emergency-token",
    label: "Emergency Queue",
    icon: Stethoscope,
  },
];

// Statistics card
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

      <p className="mt-1 text-2xl font-bold text-gray-900">
        {value}
      </p>
    </div>
  );
}

// Token status badge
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

export default function ReceptionistDashboard() {
  const [tokens, setTokens] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [emergency, setEmergency] = useState({});

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const today = todayISO();

  // Load today's hospital data
  const loadDashboard = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [tokenResult, departmentResult, emergencyResult] =
        await Promise.all([
          listTokens({ date: today }),
          listDepartments(),
          board(),
        ]);

      setTokens(
        Array.isArray(tokenResult) ? tokenResult : []
      );

      setDepartments(
        Array.isArray(departmentResult) ? departmentResult : []
      );

      setEmergency({
        cases: Array.isArray(emergencyResult?.cases)
          ? emergencyResult.cases
          : [],
        stats: emergencyResult?.stats || {},
      });
    } catch (err) {
      console.error("Receptionist dashboard error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to load dashboard data. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, [today]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  // Count tokens by status
  const count = (status) =>
    tokens.filter((token) => token.status === status).length;

  // Department-wise statistics
  const byDept = departments.map((department) => {
    const departmentTokens = tokens.filter(
      (token) =>
        String(
          token.departmentId?._id || token.departmentId
        ) === String(department._id || department.id)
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

  // Patient name
  const getPatientName = (token) =>
    token.patientId?.fullName ||
    token.patientName ||
    "Patient";

  // Doctor name
  const getDoctorName = (token) =>
    token.doctorId?.name ||
    token.doctorName ||
    "Doctor";

  // Department name
  const getDepartmentName = (token) =>
    token.departmentId?.name ||
    token.departmentName ||
    "Department";

  // Recent emergency cases
  const emergencyCases = emergency.cases || [];

  return (
    <div className="space-y-6">

      {/* Dashboard heading */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Receptionist Dashboard
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Daily hospital operations for {formatDate(today)}
          </p>
        </div>

        <button
          type="button"
          onClick={loadDashboard}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
        >
          <RefreshCw
            size={17}
            className={loading ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {/* Error message */}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Today's token statistics */}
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
          icon={Siren}
          label="Emergency Tokens"
          value={
            loading
              ? "—"
              : tokens.filter(
                  (token) => token.priority === "emergency"
                ).length
          }
          color="red"
        />

        <StatCard
          icon={AlarmClock}
          label="Late (Preserved)"
          value={
            loading
              ? "—"
              : tokens.filter(
                  (token) =>
                    token.arrivalStatus === "late_preserved"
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

      {/* Receptionist quick links */}
      <section>
        <h2 className="mb-3 text-lg font-bold text-gray-900">
          Daily Operations
        </h2>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
      </section>

      {/* Emergency overview */}
      <section className="rounded-2xl border border-red-200 bg-red-50 p-4">

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-100 text-red-600">
              <Siren size={20} />
            </span>

            <div>
              <h2 className="font-bold text-gray-900">
                Emergency Overview
              </h2>

              <p className="text-xs text-gray-600">
                Monitor active emergency cases.
              </p>
            </div>
          </div>

          <Link
            to="/receptionist/emergency-token"
            className="inline-flex items-center rounded-lg bg-red-600 px-3 py-2 text-sm font-semibold text-white hover:bg-red-700"
          >
            View Emergency Queue
          </Link>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">

          {[
            {
              label: "Active Cases",
              value: emergency.stats?.total,
            },
            {
              label: "Awaiting Assessment",
              value: emergency.stats?.awaitingAssessment,
            },
            {
              label: "Under Assessment",
              value: emergency.stats?.underAssessment,
            },
            {
              label: "Under Treatment",
              value: emergency.stats?.underTreatment,
            },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-xl border border-gray-200 bg-white p-3"
            >
              <p className="text-xs text-gray-500">
                {item.label}
              </p>

              <p className="mt-1 text-xl font-bold text-gray-900">
                {loading ? "—" : item.value ?? 0}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Department-wise statistics */}
      <section className="rounded-2xl border border-gray-200 bg-white">

        <div className="border-b border-gray-200 px-5 py-4">
          <h2 className="font-bold text-gray-900">
            Department-wise Patients
          </h2>
        </div>

        <div className="divide-y divide-gray-100">

          {byDept.length === 0 && (
            <p className="px-5 py-8 text-center text-sm text-gray-500">
              {loading
                ? "Loading departments..."
                : "No departments yet."}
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

        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4">
          <h2 className="font-bold text-gray-900">
            Today's Appointments
          </h2>

          <Link
            to="/receptionist/queue-list"
            className="text-xs font-semibold text-blue-600 hover:underline"
          >
            View Queue
          </Link>
        </div>

        <div className="divide-y divide-gray-100">

          {tokens.length === 0 && (
            <p className="px-5 py-8 text-center text-sm text-gray-500">
              {loading
                ? "Loading appointments..."
                : "No appointments for today."}
            </p>
          )}

          {tokens.slice(0, 6).map((token) => (
            <div
              key={token._id || token.id}
              className="flex items-center justify-between gap-3 px-5 py-3"
            >
              <div className="min-w-0">
                <p className="text-sm font-semibold text-gray-900">
                  <span className="text-blue-600">
                    {token.tokenId}
                  </span>
                  {" · "}
                  {getPatientName(token)}
                </p>

                <p className="truncate text-xs text-gray-500">
                  {getDoctorName(token)} ·{" "}
                  {getDepartmentName(token)} ·{" "}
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