
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  HeartPulse,
  RefreshCw,
  Siren,
} from "lucide-react";

import useEmergencyBoard from "../../hooks/useEmergencyBoard";
import PageHeader from "../../components/common/PageHeader";
import StatCard from "../../components/common/StatCard";
import EmergencyCaseForm from "../../components/emergency/EmergencyCaseForm";
import EmergencyCaseList from "../../components/emergency/EmergencyCaseList";

export default function Emergency() {
  const { cases, stats, loading, error, reload } =
    useEmergencyBoard();

  const underAssessment = cases.filter(
    (item) => item.status === "under_assessment"
  ).length;

  const statCards = [
    {
      icon: Siren,
      label: "Awaiting Assessment",
      value: stats?.awaitingAssessment ?? 0,
      tone: "warning",
    },
    {
      icon: HeartPulse,
      label: "Under Assessment",
      value: underAssessment,
      tone: "primary",
    },
    {
      icon: Clock,
      label: "Under Treatment",
      value: stats?.underTreatment ?? 0,
      tone: "primary",
    },
    {
      icon: AlertTriangle,
      label: "Critical (active)",
      value: stats?.critical ?? 0,
      tone: "danger",
    },
    {
      icon: CheckCircle2,
      label: "Completed",
      value: "—",
      tone: "success",
    },
    
  ];

  return (
    <div>
      <PageHeader
        title="Emergency Token"
        description="Register a potential emergency at the desk — no appointment or normal token needed."
        action={
          <button
            type="button"
            onClick={reload}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw
              className={`h-4 w-4 ${
                loading ? "animate-spin" : ""
              }`}
            />
            Refresh
          </button>
        }
      />

      {error && (
        <div className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
        {statCards.map((stat) => (
          <StatCard
            key={stat.label}
            icon={stat.icon}
            label={stat.label}
            value={stat.value}
            tone={stat.tone}
          />
        ))}
      </div>

      <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <EmergencyCaseForm onCreated={reload} />
        </div>

        <div className="lg:col-span-3">
          <EmergencyCaseList
            cases={cases}
            clinical={false}
            loading={loading}
            onChanged={reload}
          />
        </div>
      </div>
    </div>
  );
}
