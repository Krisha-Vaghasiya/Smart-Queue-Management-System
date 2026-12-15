
import {
  ClipboardCheck,
  History,
  PlayCircle,
  CheckCircle2,
  XCircle,
  Stethoscope,
  Clock,
} from "lucide-react";

import EmergencyStatusBadge from "./EmergencyStatusBadge";
import EmergencyPriorityBadge from "./EmergencyPriorityBadge";
import { formatDateTime } from "../../utils/qtrack";
import { isActiveCase } from "../../utils/emergency";

export default function EmergencyCaseCard({
  item,
  clinical = false,
  onAssess,
  onAction,
  busy,
}) {
  const active = isActiveCase(item);
  const unassessed = item.clinicalPriority === "unassigned";

  return (
    <div className={`rounded-2xl border bg-white p-4 shadow-sm ${
      active ? "border-gray-200" : "border-gray-100 opacity-80"
    }`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-base font-extrabold text-red-600">
            {item.caseNumber}
          </p>
          <p className="text-xs text-gray-500">
            Reported {formatDateTime(item.createdAt || item.created_date)}
            {item.reportedBy ? ` by ${item.reportedBy}` : ""}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <EmergencyPriorityBadge priority={item.clinicalPriority} />
          <EmergencyStatusBadge status={item.status} />
        </div>
      </div>

      <div className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
        <p>
          <span className="text-gray-500">Patient: </span>
          <span className="font-semibold">{item.patientName}</span>
          {item.patientAge ? ` · ${item.patientAge}y` : ""}
          {item.bloodGroup ? ` · ${item.bloodGroup}` : ""}
        </p>

        <p>
          <span className="text-gray-500">Department: </span>
          {item.departmentName}
        </p>

        <p>
          <span className="text-gray-500">Clinician: </span>
          {item.assignedDoctorName
            ? `Dr. ${item.assignedDoctorName}`
            : "Not assigned yet"}
        </p>

        <p className="truncate">
          <span className="text-gray-500">Phone: </span>
          {item.patientPhone || "—"}
        </p>
      </div>

      <p className="mt-2 rounded-xl bg-gray-50 px-3 py-2 text-xs">
        <span className="text-gray-500">Reported condition: </span>
        {item.emergencyReason}
      </p>

      {item.clinicalNotes && (
        <p className="mt-2 rounded-xl bg-blue-50 px-3 py-2 text-xs">
          <span className="text-gray-500">Clinical notes: </span>
          {item.clinicalNotes}
        </p>
      )}

      {item.tokenId && (
        <div className="mt-2 flex flex-wrap items-center gap-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs">
          <span className="inline-flex items-center gap-1 font-semibold text-red-600">
            <Stethoscope className="h-3.5 w-3.5" />
            Emergency token {item.tokenId}
          </span>

          <span className="inline-flex items-center gap-1 text-gray-500">
            <Clock className="h-3.5 w-3.5" />
            Queue position {item.queuePosition || "—"}
            {item.estimatedWaitingTime
              ? ` · wait ${item.estimatedWaitingTime} min`
              : " · no wait"}
          </span>
        </div>
      )}

      {item.status === "transferred" && (
        <p className="mt-2 text-xs text-gray-500">
          Transferred from {item.transferredFromDepartment} to{" "}
          {item.transferredToDepartment}.
        </p>
      )}

      <div className="mt-3 flex flex-wrap gap-1.5">
        {active && item.status === "awaiting_assessment" && (
          <button
            type="button"
            disabled={busy || !clinical}
            onClick={() => clinical && onAssess(item)}
            className="flex items-center rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
          >
            <ClipboardCheck className="mr-1.5 h-3.5 w-3.5" />
            {clinical ? "Assess case" : "Awaiting clinical assessment"}
          </button>
        )}

        {active && item.status === "under_assessment" && (
          <button
            type="button"
            disabled={busy}
            onClick={() => onAction(item, "under_treatment")}
            className="flex items-center rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
          >
            <PlayCircle className="mr-1.5 h-3.5 w-3.5" />
            Start treatment
          </button>
        )}

        {active && item.status === "under_treatment" && (
          <button
            type="button"
            disabled={busy}
            onClick={() => onAction(item, "completed")}
            className="flex items-center rounded-lg bg-green-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
          >
            <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
            Complete
          </button>
        )}

        {active && (
          <>
            {/* Transfer is not implemented by the API yet, so the button is hidden. */}
            <button
              type="button"
              disabled={busy}
              onClick={() => onAction(item, "cancelled")}
              className="flex items-center rounded-lg px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
            >
              <XCircle className="mr-1.5 h-3.5 w-3.5" />
              Cancel
            </button>
          </>
        )}

        <button
          type="button"
          onClick={() => onAction(item, "view")}
          className="flex items-center rounded-lg px-3 py-2 text-xs font-medium text-gray-600 hover:bg-gray-100"
        >
          <History className="mr-1.5 h-3.5 w-3.5" />
          History
        </button>
      </div>

      {unassessed && !clinical && active && (
        <p className="mt-2 text-xs text-gray-500">
          Clinical priority is assigned by clinical staff only. Reception
          cannot set it.
        </p>
      )}
    </div>
  );
}
