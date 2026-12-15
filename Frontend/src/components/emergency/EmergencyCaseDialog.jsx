
import EmergencyStatusBadge from "./EmergencyStatusBadge";
import EmergencyPriorityBadge from "./EmergencyPriorityBadge";
import { statusLabel } from "../../utils/emergency";
import { formatDateTime } from "../../utils/qtrack";

const detailRows = [
  ["Patient", (c) => `${c.patientName || "—"}${c.patientAge ? ` · ${c.patientAge}y` : ""}${c.bloodGroup ? ` · ${c.bloodGroup}` : ""}`],
  ["Phone", (c) => c.patientPhone || "—"],
  ["Department", (c) => c.departmentName || "—"],
  ["Clinician", (c) => c.assignedDoctorName ? `Dr. ${c.assignedDoctorName}` : "Not assigned yet"],
  ["Reported condition", (c) => c.emergencyReason || "—"],
  ["Clinical notes", (c) => c.clinicalNotes || "—"],
  ["Assessed by", (c) => c.assessedBy ? `${c.assessedBy} · ${formatDateTime(c.assessedAt)}` : "Not assessed yet"],
  ["Emergency token", (c) => c.tokenId || "—"],
  ["Queue position", (c) => c.queuePosition ? `${c.queuePosition}${c.estimatedWaitingTime ? ` · ${c.estimatedWaitingTime} min` : ""}` : "—"],
  ["Transferred", (c) => c.transferredAt ? `${c.transferredFromDepartment} → ${c.transferredToDepartment} · ${formatDateTime(c.transferredAt)}` : "—"],
  ["Closed", (c) => c.closedAt ? formatDateTime(c.closedAt) : "—"],
  ["Registered by", (c) => `${c.reportedBy || "Reception desk"} · ${formatDateTime(c.createdAt || c.created_date)}`],
];

export default function EmergencyCaseDialog({
  item,
  open,
  onOpenChange,
}) {
  if (!open || !item) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-xl bg-white p-5 shadow-xl">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-lg font-bold">
            {item.caseNumber}
          </h2>

          <EmergencyPriorityBadge priority={item.clinicalPriority} />
          <EmergencyStatusBadge status={item.status} />
        </div>

        <p className="mt-1 text-sm text-gray-500">
          Emergency case record and audit trail
        </p>

        <div className="mt-5 divide-y divide-gray-100">
          {detailRows.map(([label, get]) => (
            <div
              key={label}
              className="flex items-start justify-between gap-4 py-3"
            >
              <p className="text-xs text-gray-500">
                {label}
              </p>

              <p className="max-w-[62%] break-words text-right text-sm font-medium">
                {get(item)}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-5 border-t pt-4">
          <h3 className="text-sm font-bold">
            Audit log
          </h3>

          <p className="py-3 text-xs text-gray-500">
            Audit history will be available after the local audit-log API is implemented.
          </p>
        </div>

        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="rounded-lg bg-gray-100 px-4 py-2 text-sm font-medium hover:bg-gray-200"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
