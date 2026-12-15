
import { Link } from "react-router-dom";
import {
  Users,
  Clock,
  Stethoscope,
  CheckCircle2,
  XCircle,
  ArrowRight,
  BadgeCheck,
  Siren,
  AlarmClock,
} from "lucide-react";

import useDoctorQueue from "../../hooks/useDoctorQueue";
import useEmergencyBoard from "../../hooks/useEmergencyBoard";

const formatDate = (date) => {
  if (!date) return "—";

  return new Date(date).toLocaleDateString("en-IN");
};

function StatCard({ icon: Icon, label, value, color }) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-4">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-gray-500">{label}</p>
        <Icon className={`h-5 w-5 ${color}`} />
      </div>
      <p className="mt-3 text-2xl font-bold text-gray-900">{value}</p>
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex justify-between gap-3 text-sm">
      <span className="text-gray-500">{label}</span>
      <span className="text-right font-medium text-gray-900">
        {value || "—"}
      </span>
    </div>
  );
}

function StatusBadge({ status }) {
  const styles = {
    waiting: "bg-yellow-100 text-yellow-700",
    in_progress: "bg-blue-100 text-blue-700",
    completed: "bg-green-100 text-green-700",
    cancelled: "bg-gray-100 text-gray-600",
    missed: "bg-red-100 text-red-700",
  };

  const label = (status || "unknown").replace("_", " ");

  return (
    <span
      className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
        styles[status] || "bg-gray-100 text-gray-600"
      }`}
    >
      {label}
    </span>
  );
}

export default function DoctorDashboard() {
  const {
    doctor,
    tokens,
    today,
    loading,
    error,
  } = useDoctorQueue();

  const {
    stats: emergencyStats,
    error: emergencyError,
  } = useEmergencyBoard();

  const todays = tokens.filter(
    (token) =>
      String(token.appointmentDate).slice(0, 10) === today
  );

  const count = (status) =>
    todays.filter((token) => token.status === status).length;

  const lateArrivals = todays.filter(
    (token) => token.arrivalStatus === "late_preserved"
  ).length;

  if (!loading && !doctor) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold text-gray-900">
          Doctor Dashboard
        </h1>

        <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center">
          <Stethoscope className="mx-auto h-10 w-10 text-gray-400" />

          <h2 className="mt-3 text-lg font-bold text-gray-900">
            No doctor profile linked
          </h2>

          <p className="mt-2 text-sm text-gray-500">
            Your account is not linked to a doctor record yet.
            Ask the hospital administrator to link your account
            under Manage Doctors.
          </p>

          {error && (
            <p className="mt-3 text-sm text-red-600">{error}</p>
          )}
        </div>
      </div>
    );
  }

  const departmentName =
    doctor?.departmentId?.name || "Department not assigned";

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {doctor ? `Dr. ${doctor.name}` : "Doctor Dashboard"}
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            {doctor
              ? `${doctor.specialization || "Consultant"} · ${departmentName}`
              : "Loading your details..."}
          </p>
        </div>

        <Link
          to="/doctor/queue"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
        >
          Open my queue
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {error && (
        <p className="rounded-xl bg-red-50 p-3 text-sm text-red-600">
          {error}
        </p>
      )}

      {/* Statistics */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard
          icon={Users}
          label="Total Patients"
          value={loading ? "—" : todays.length}
          color="text-blue-600"
        />

        <StatCard
          icon={Clock}
          label="Waiting"
          value={loading ? "—" : count("waiting")}
          color="text-yellow-600"
        />

        <StatCard
          icon={Stethoscope}
          label="In Progress"
          value={loading ? "—" : count("in_progress")}
          color="text-blue-600"
        />

        <StatCard
          icon={CheckCircle2}
          label="Completed"
          value={loading ? "—" : count("completed")}
          color="text-green-600"
        />

        <StatCard
          icon={XCircle}
          label="Cancelled"
          value={loading ? "—" : count("cancelled")}
          color="text-gray-500"
        />

        <StatCard
          icon={AlarmClock}
          label="Late Arrivals"
          value={loading ? "—" : lateArrivals}
          color="text-orange-600"
        />
      </div>

      {/* Emergency Section */}
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-red-100 p-2.5 text-red-600">
            <Siren className="h-5 w-5" />
          </div>

          <div>
            <p className="text-sm font-bold text-gray-900">
              {emergencyStats?.awaiting_assessment
                ? `${emergencyStats.awaiting_assessment} emergency case${
                    emergencyStats.awaiting_assessment > 1 ? "s" : ""
                  } awaiting assessment`
                : "No emergency cases awaiting assessment"}
            </p>

            <p className="text-xs text-gray-500">
              Emergency priority can only be assigned by clinical staff.
            </p>

            {emergencyError && (
              <p className="mt-1 text-xs text-red-600">
                {emergencyError}
              </p>
            )}
          </div>
        </div>

        <Link
          to="/doctor/EmergencyCases"
          className="rounded-xl border border-red-200 bg-white px-4 py-2 text-center text-sm font-semibold text-red-600 hover:bg-red-100"
        >
          Open emergency cases
        </Link>
      </div>

      {/* Profile and Today's Appointments */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Doctor Profile */}
        <div className="rounded-2xl border border-gray-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
            Doctor Profile
          </p>

          <h2 className="mt-2 text-lg font-bold text-gray-900">
            {doctor?.name || "—"}
          </h2>

          <div className="mt-4 space-y-3">
            <Row label="Department" value={departmentName} />

            <Row
              label="Specialization"
              value={doctor?.specialization}
            />

            <Row
              label="Qualification"
              value={doctor?.qualification}
            />

            <Row
              label="Average consultation"
              value={
                doctor?.avgConsultationMinutes
                  ? `${doctor.avgConsultationMinutes} min`
                  : "—"
              }
            />
          </div>

          <div className="mt-5 flex items-center gap-2 rounded-xl bg-gray-50 px-3 py-3">
            <BadgeCheck
              className={`h-5 w-5 ${
                doctor?.isAvailable === false
                  ? "text-gray-400"
                  : "text-green-600"
              }`}
            />

            <p className="text-xs font-semibold text-gray-700">
              {doctor?.isAvailable === false
                ? "Currently unavailable"
                : "Available for appointments"}
            </p>
          </div>
        </div>

        {/* Today's Appointments */}
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white lg:col-span-2">
          <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4">
            <h2 className="text-sm font-bold text-gray-900">
              Today's Appointments
            </h2>

            <Link
              to="/doctor/queue"
              className="text-xs font-semibold text-blue-600 hover:underline"
            >
              Manage queue
            </Link>
          </div>

          {loading ? (
            <p className="px-5 py-10 text-center text-sm text-gray-500">
              Loading appointments...
            </p>
          ) : todays.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-gray-500">
              No appointments scheduled for today.
            </p>
          ) : (
            <div className="divide-y divide-gray-100">
              {todays.slice(0, 6).map((token) => (
                <div
                  key={token._id}
                  className="flex items-center justify-between gap-3 px-5 py-4"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-gray-900">
                      <span className="text-blue-600">
                        {token.tokenId}
                      </span>
                      {" · "}
                      {token.patientId?.fullName || "Unknown patient"}
                    </p>

                    <p className="mt-1 truncate text-xs text-gray-500">
                      {token.symptoms || "No symptoms noted"}
                    </p>

                    <p className="mt-1 text-xs text-gray-400">
                      {formatDate(token.appointmentDate)}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-col items-end gap-2">
                    <StatusBadge status={token.status} />

                    {token.arrivalStatus === "late_preserved" && (
                      <span className="text-xs font-medium text-orange-600">
                        Late arrival · Place preserved
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
