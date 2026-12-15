
export const EMERGENCY_STATUS_LIST = [
  "awaiting_assessment",
  "under_assessment",
  "under_treatment",
  "completed",
  "cancelled",
];

export const STATUS_META = {
  awaiting_assessment: {
    label: "Awaiting Assessment",
    className: "bg-amber-50 text-amber-700 border-amber-200",
  },
  under_assessment: {
    label: "Under Assessment",
    className: "bg-sky-50 text-sky-700 border-sky-200",
  },
  under_treatment: {
    label: "Under Treatment",
    className: "bg-blue-50 text-blue-700 border-blue-200",
  },
  completed: {
    label: "Completed",
    className: "bg-green-50 text-green-700 border-green-200",
  },
  
  cancelled: {
    label: "Cancelled",
    className: "bg-slate-100 text-slate-600 border-slate-200",
  },
};

export const ACTIVE_STATUSES = [
  "awaiting_assessment",
  "under_assessment",
  "under_treatment",
];

export const PRIORITY_META = {
  unassigned: {
    label: "Not assessed",
    className: "bg-slate-100 text-slate-600 border-slate-200",
  },
  critical: {
    label: "Critical",
    className: "bg-red-50 text-red-700 border-red-200",
  },
  high: {
    label: "High",
    className: "bg-amber-50 text-amber-700 border-amber-200",
  },
  moderate: {
    label: "Moderate",
    className: "bg-sky-50 text-sky-700 border-sky-200",
  },
};

export const CLINICAL_PRIORITIES = [
  { value: "critical", label: "Critical — immediate attention" },
  { value: "high", label: "High — next available clinician" },
  { value: "moderate", label: "Moderate — priority over routine queue" },
];

export const BLOOD_GROUP_OPTIONS = [
  "A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-",
];

export function isActiveCase(record) {
  return ACTIVE_STATUSES.includes(record?.status);
}

export function statusLabel(status) {
  return STATUS_META[status]?.label || status || "—";
}

export function priorityLabel(priority) {
  return PRIORITY_META[priority]?.label || "Not assessed";
}
