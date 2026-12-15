
import { X } from "lucide-react";

const formatDateTime = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString();
};

const rows = [
  ["Token Number", (t) => t.tokenId],
  ["Patient", (t) => t.patientId?.fullName],
  ["Phone", (t) => t.patientId?.phone],
  ["Doctor", (t) => t.doctorId?.name],
  ["Department", (t) => t.departmentId?.name],
  ["Appointment Date", (t) => formatDateTime(t.appointmentDate)],
  ["Actual Arrival", (t) => formatDateTime(t.arrivalAt)],
  ["Delay", (t) => t.arrivalAt ? `${t.delayMinutes ?? 0} min` : "—"],
  [
    "Priority Preserved",
    (t) => t.arrivalStatus ? (t.priorityPreserved ? "Yes" : "No") : "—",
  ],
  ["Arrival Status", (t) => t.arrivalStatus],
  ["Rejoined At", (t) => formatDateTime(t.rejoinedAt)],
  ["Checked in by", (t) => t.checkedInBy],
  ["Queue Position", (t) => t.queuePosition],
  [
    "Estimated Wait",
    (t) => `${t.estimatedWaitingTime ?? 0} min`,
  ],
  ["Source", (t) => t.isWalkIn ? "Walk-in" : "Online booking"],
  ["Priority", (t) => t.priority],
  ["Clinical Priority", (t) => t.clinicalPriority],
  ["Symptoms", (t) => t.symptoms],
  ["Consultation Started", (t) => formatDateTime(t.startedAt)],
  ["Consultation Completed", (t) => formatDateTime(t.completedAt)],
  [
    "Consultation Duration",
    (t) => `${t.consultationDuration ?? 0} min`,
  ],
  ["Cancelled At", (t) => formatDateTime(t.cancelledAt)],
  ["Missed At", (t) => formatDateTime(t.missedAt)],
];

export default function TokenDetailDialog({
  token,
  open,
  onOpenChange,
}) {
  if (!open || !token) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={() => onOpenChange(false)}
    >
      <div
        className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between">
          <div>
            <h2 className="text-lg font-bold">
              Token {token.tokenId}
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Status: {token.status}
            </p>
            <p className="text-sm text-gray-500">
              {token.priority === "emergency"
                ? "Emergency priority token"
                : "Standard priority token"}
            </p>
          </div>

          <button
            onClick={() => onOpenChange(false)}
            className="rounded-lg p-2 hover:bg-gray-100"
            aria-label="Close dialog"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="max-h-[65vh] divide-y overflow-y-auto pr-2">
          {rows.map(([label, get]) => (
            <div
              key={label}
              className="flex items-start justify-between gap-4 py-2"
            >
              <p className="text-xs text-gray-500">{label}</p>
              <p className="max-w-[60%] break-words text-right text-sm font-medium">
                {get(token) || "—"}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
