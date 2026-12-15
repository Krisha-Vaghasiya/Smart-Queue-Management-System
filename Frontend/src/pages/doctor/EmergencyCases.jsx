
import {
  AlertTriangle,
  Clock,
  HeartPulse,
  RefreshCw,
  Siren,
} from "lucide-react";

import useEmergencyBoard from "../../hooks/useEmergencyBoard";
import EmergencyCaseList from "../../components/emergency/EmergencyCaseList";

function StatCard({ icon: Icon, label, value, color }) {
  return (
    <div className="rounded-2xl border bg-white p-4 shadow-sm">
      <div className={`mb-3 flex h-10 w-10 items-center justify-center rounded-xl ${color}`}>
        <Icon className="h-5 w-5" />
      </div>

      <p className="text-sm text-gray-500">{label}</p>
      <p className="mt-1 text-2xl font-bold">{value}</p>
    </div>
  );
}

export default function EmergencyCases() {
  const {
    cases,
    doctor,
    isClinicalStaff,
    loading,
    error,
    reload,
  } = useEmergencyBoard();

  const activeCases = cases.filter(
    (item) =>
      !["completed", "cancelled", "transferred"].includes(item.status)
  );

  const stats = {
    awaiting_assessment: activeCases.filter(
      (item) => item.status === "awaiting_assessment"
    ).length,

    under_assessment: activeCases.filter(
      (item) => item.status === "under_assessment"
    ).length,

    under_treatment: activeCases.filter(
      (item) => item.status === "under_treatment"
    ).length,

    critical: activeCases.filter(
      (item) => item.clinicalPriority === "critical"
    ).length,
  };

  return (
    <div>
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold">Emergency Cases</h1>

          <p className="mt-1 text-sm text-gray-500">
            {doctor
              ? `${doctor.departmentId?.name || "Department"} · Emergency cases`
              : "Emergency cases for your department"}
          </p>
        </div>

        <button
          onClick={reload}
          disabled={loading}
          className="flex items-center justify-center rounded-lg border px-4 py-2 text-sm font-semibold hover:bg-gray-50 disabled:opacity-50"
        >
          <RefreshCw
            className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`}
          />
          Refresh
        </button>
      </div>

      {error && (
        <div className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-600">
          {error}
        </div>
      )}

      {!loading && !isClinicalStaff ? (
        <div className="rounded-xl border bg-white p-6 text-center">
          <AlertTriangle className="mx-auto mb-3 h-10 w-10 text-orange-500" />

          <h2 className="font-semibold">Clinical access required</h2>

          <p className="mt-2 text-sm text-gray-500">
            Emergency priority may only be assigned by qualified clinical
            staff. Ask the administrator to link your account to a doctor
            record.
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard
              icon={Siren}
              label="Awaiting Assessment"
              value={loading ? "—" : stats.awaiting_assessment}
              color="bg-orange-100 text-orange-600"
            />

            <StatCard
              icon={HeartPulse}
              label="Under Assessment"
              value={loading ? "—" : stats.under_assessment}
              color="bg-blue-100 text-blue-600"
            />

            <StatCard
              icon={Clock}
              label="Under Treatment"
              value={loading ? "—" : stats.under_treatment}
              color="bg-purple-100 text-purple-600"
            />

            <StatCard
              icon={AlertTriangle}
              label="Critical (Active)"
              value={loading ? "—" : stats.critical}
              color="bg-red-100 text-red-600"
            />
          </div>

          <div className="mt-6">
            <EmergencyCaseList
              cases={cases}
              clinical={isClinicalStaff}
              loading={loading}
              onChanged={reload}
            />
          </div>

          <p className="mt-4 rounded-xl bg-gray-50 px-4 py-3 text-xs text-gray-500">
            Clinical priority is recorded by clinicians only. Reception
            staff and AI assistants do not decide whether an emergency
            patient can wait.
          </p>
        </>
      )}
    </div>
  );
}
