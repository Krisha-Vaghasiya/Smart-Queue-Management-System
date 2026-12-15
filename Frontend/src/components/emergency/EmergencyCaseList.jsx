
import { useState } from "react";

import { updateCase } from "../../services/emergencyService";
import EmergencyCaseCard from "./EmergencyCaseCard";
import AssessEmergencyDialog from "./AssessEmergencyDialog";
import EmergencyCaseDialog from "./EmergencyCaseDialog";
import { isActiveCase } from "../../utils/emergency";

export default function EmergencyCaseList({
  cases = [],
  clinical = false,
  loading,
  onChanged,
}) {
  const [filter, setFilter] = useState("active");
  const [assess, setAssess] = useState(null);
  const [detail, setDetail] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");

  const visible =
    filter === "active"
      ? cases.filter(isActiveCase)
      : cases;

  const act = async (item, action) => {
    if (action === "view") {
      setDetail(item);
      return;
    }

    const caseId = item._id || item.id;

    setBusyId(caseId);
    setError("");

    try {
      await updateCase(caseId, {
        action: "status",
        status: action,
      });

      if (onChanged) {
        await onChanged();
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.response?.data?.error ||
        err.message ||
        "Could not update the emergency case."
      );
    } finally {
      setBusyId(null);
    }
  };

  const refresh = async () => {
    if (onChanged) {
      await onChanged();
    }

    setAssess(null);
  };

  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-2">
        <p className="text-sm font-bold">
          Emergency cases
        </p>

        <div className="flex rounded-lg bg-gray-100 p-0.5">
          {[
            { key: "active", label: "Active" },
            { key: "all", label: "All" },
          ].map((option) => (
            <button
              key={option.key}
              type="button"
              onClick={() => setFilter(option.key)}
              className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
                filter === option.key
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-gray-500"
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="mb-3 rounded-xl bg-red-50 px-3 py-2 text-sm font-medium text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="h-40 animate-pulse rounded-2xl border bg-gray-50" />
      ) : visible.length === 0 ? (
        <p className="rounded-2xl border border-dashed px-4 py-10 text-center text-sm text-gray-500">
          {filter === "active"
            ? "No active emergency cases right now."
            : "No emergency cases recorded yet."}
        </p>
      ) : (
        <div className="space-y-3">
          {visible.map((item) => {
            const caseId = item._id || item.id;

            return (
              <EmergencyCaseCard
                key={caseId}
                item={item}
                clinical={clinical}
                busy={busyId === caseId}
                onAssess={setAssess}
                onAction={act}
              />
            );
          })}
        </div>
      )}

      <AssessEmergencyDialog
        item={assess}
        open={!!assess}
        onOpenChange={(open) => !open && setAssess(null)}
        onDone={refresh}
      />


      <EmergencyCaseDialog
        item={detail}
        open={!!detail}
        onOpenChange={(open) => !open && setDetail(null)}
      />
    </div>
  );
}
