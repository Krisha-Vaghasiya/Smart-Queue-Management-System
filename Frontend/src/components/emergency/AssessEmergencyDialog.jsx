
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

import { assessCase } from "../../services/emergencyService";
import { CLINICAL_PRIORITIES } from "../../utils/emergency";

export default function AssessEmergencyDialog({
  item,
  open,
  onOpenChange,
  onDone,
}) {
  const [priority, setPriority] = useState("high");
  const [notes, setNotes] = useState("");
  const [outcome, setOutcome] = useState("under_treatment");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      setPriority("high");
      setNotes("");
      setOutcome("under_treatment");
      setError("");
    }
  }, [open]);

  const submit = async () => {
    if (!item?._id && !item?.id) {
      setError("Emergency case ID is missing.");
      return;
    }

    setBusy(true);
    setError("");

    try {
      await assessCase(item._id || item.id, {
        clinicalPriority: priority,
        clinicalNotes: notes,
        nextStatus: outcome,
      });

      onOpenChange(false);
      if (onDone) onDone();
    } catch (e) {
      setError(
        e.response?.data?.message ||
        e.response?.data?.error ||
        e.message ||
        "Could not save the assessment."
      );
    } finally {
      setBusy(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
        <h2 className="text-xl font-bold">
          Clinical assessment · {item?.caseNumber}
        </h2>

        <p className="mt-1 text-sm text-gray-500">
          {item?.patientName} · {item?.departmentName}
        </p>

        {error && (
          <div className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="mt-5 space-y-4">
          <div>
            <label className="text-sm font-medium">Clinical priority</label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              className="mt-1.5 w-full rounded-lg border p-2.5"
            >
              {CLINICAL_PRIORITIES.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-sm font-medium">Assessment notes</label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Observations, vitals and the plan"
              className="mt-1.5 w-full rounded-lg border p-2.5"
            />
          </div>

          <div>
            <label className="text-sm font-medium">After assessment</label>
            <select
              value={outcome}
              onChange={(e) => setOutcome(e.target.value)}
              className="mt-1.5 w-full rounded-lg border p-2.5"
            >
              <option value="under_assessment">
                Keep under assessment
              </option>
              <option value="under_treatment">
                Move to under treatment
              </option>
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              onClick={() => onOpenChange(false)}
              disabled={busy}
              className="rounded-lg px-4 py-2 text-sm hover:bg-gray-100"
            >
              Cancel
            </button>

            <button
              onClick={submit}
              disabled={busy}
              className="flex items-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
            >
              {busy ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                "Save assessment"
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
