
import { AlertTriangle } from "lucide-react";
import {
  PRIORITY_META,
  priorityLabel,
} from "../../utils/emergency";

export default function EmergencyPriorityBadge({
  priority,
  className = "",
}) {
  const meta =
    PRIORITY_META[priority] || PRIORITY_META.unassigned;

  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-wide ${meta.className} ${className}`}
    >
      {priority && priority !== "unassigned" && (
        <AlertTriangle className="h-3 w-3" />
      )}

      {priorityLabel(priority)}
    </span>
  );
}
