
import {
  STATUS_META,
  statusLabel,
} from "../../utils/emergency";

export default function EmergencyStatusBadge({
  status,
  className = "",
}) {
  const meta =
    STATUS_META[status] || STATUS_META.awaiting_assessment;

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${meta.className} ${className}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {statusLabel(status)}
    </span>
  );
}
