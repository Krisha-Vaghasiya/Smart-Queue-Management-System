
import { AlertTriangle } from "lucide-react";

const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

function StatusBadge({ status }) {
  const styles = {
    waiting: "bg-yellow-100 text-yellow-700",
    in_progress: "bg-blue-100 text-blue-700",
    completed: "bg-green-100 text-green-700",
    cancelled: "bg-red-100 text-red-700",
    missed: "bg-gray-100 text-gray-700",
  };

  return (
    <span
      className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
        styles[status] || "bg-gray-100 text-gray-700"
      }`}
    >
      {status?.replace("_", " ") || "Unknown"}
    </span>
  );
}

function ArrivalPolicyBadge({ token }) {
  if (!token.arrivalStatus) return null;

  const labels = {
    on_time: "On time",
    late_preserved: "Late - place preserved",
    missed_turn: "Missed turn",
    rejoined: "Rejoined",
  };

  return (
    <span className="rounded-full bg-gray-100 px-2 py-1 text-[10px] text-gray-600">
      {labels[token.arrivalStatus] || token.arrivalStatus}
    </span>
  );
}

export default function TokenTable({
  tokens = [],
  mode = "admin",
  onAction,
  busyId,
  readOnly = false,
  showDate = false,
}) {
  const currentPatientExists =
    mode === "doctor" &&
    tokens.some((token) => token.status === "in_progress");

  const canCancel = (token) =>
    token.status === "waiting" ||
    token.status === "in_progress";

  return (
    <div className="overflow-x-auto rounded-2xl border bg-white">
      <table className="w-full min-w-[720px] border-collapse text-sm">
        <thead>
          <tr className="border-b bg-gray-50 text-left text-xs uppercase text-gray-500">
            <th className="px-4 py-3">Token</th>

            {mode !== "patient" && (
              <th className="px-4 py-3">Patient</th>
            )}

            {mode === "patient" && (
              <th className="px-4 py-3">Doctor</th>
            )}

            {(mode === "admin" || showDate) && (
              <th className="px-4 py-3">Date</th>
            )}

            {mode === "admin" && (
              <th className="px-4 py-3">Department</th>
            )}

            {mode === "doctor" && (
              <th className="px-4 py-3">Symptoms</th>
            )}

            <th className="px-4 py-3">Position</th>
            <th className="px-4 py-3">Status</th>

            {!readOnly && (
              <th className="px-4 py-3 text-right">Action</th>
            )}
          </tr>
        </thead>

        <tbody>
          {tokens.map((token) => (
            <tr
              key={token._id}
              className="border-b last:border-0 hover:bg-gray-50"
            >
              <td className="whitespace-nowrap px-4 py-3">
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-blue-600">
                    {token.tokenId}
                  </span>

                  {token.priority === "emergency" && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-1.5 py-0.5 text-[10px] font-bold text-red-600">
                      <AlertTriangle className="h-3 w-3" />
                      Emergency
                    </span>
                  )}
                </div>

                {mode === "patient" && (
                  <p className="mt-1 text-xs text-gray-500">
                    {formatDate(token.appointmentDate)}
                  </p>
                )}
              </td>

              {mode !== "patient" && (
                <td className="px-4 py-3">
                  <p className="font-medium">
                    {token.patientId?.fullName || "—"}
                  </p>

                  {token.isWalkIn && (
                    <p className="text-xs text-gray-500">
                      Walk-in
                    </p>
                  )}
                </td>
              )}

              {mode === "patient" && (
                <td className="px-4 py-3">
                  <p className="font-medium">
                    {token.doctorId?.name || "—"}
                  </p>

                  <p className="text-xs text-gray-500">
                    {token.departmentId?.name || "—"}
                  </p>
                </td>
              )}

              {(mode === "admin" || showDate) && (
                <td className="whitespace-nowrap px-4 py-3 text-gray-500">
                  {formatDate(token.appointmentDate)}
                </td>
              )}

              {mode === "admin" && (
                <td className="px-4 py-3 text-gray-500">
                  {token.departmentId?.name || "—"}
                </td>
              )}

              {mode === "doctor" && (
                <td className="max-w-[220px] px-4 py-3 text-gray-500">
                  <span className="line-clamp-2">
                    {token.symptoms || "—"}
                  </span>
                </td>
              )}

              <td className="px-4 py-3">
                <span className="font-semibold">
                  {token.queuePosition ?? "—"}
                </span>

                {token.status === "waiting" &&
                  token.estimatedWaitingTime > 0 && (
                    <span className="ml-1 text-xs text-gray-500">
                      · {token.estimatedWaitingTime}m
                    </span>
                  )}
              </td>

              <td className="px-4 py-3">
                <div className="flex flex-col items-start gap-1">
                  <StatusBadge status={token.status} />
                  <ArrivalPolicyBadge token={token} />
                </div>
              </td>

              {!readOnly && (
                <td className="px-4 py-3 text-right">
                  <div className="flex justify-end gap-1.5">
                    {mode === "doctor" &&
                      token.status === "waiting" && (
                        <button
                          disabled={
                            currentPatientExists ||
                            !!busyId
                          }
                          onClick={() => onAction(token, "start")}
                          className="rounded-lg border px-3 py-1.5 text-xs font-semibold hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          Start
                        </button>
                      )}

                    {mode === "doctor" &&
                      token.status === "in_progress" && (
                        <button
                          disabled={!!busyId}
                          onClick={() => onAction(token, "complete")}
                          className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                        >
                          Complete
                        </button>
                      )}

                    {mode === "admin" &&
                      token.status === "waiting" &&
                      !token.arrivalAt &&
                      token.priority !== "emergency" && (
                        <button
                          onClick={() => onAction(token, "checkin")}
                          className="rounded-lg border px-3 py-1.5 text-xs hover:bg-gray-50"
                        >
                          Check in
                        </button>
                      )}

                    {mode === "admin" && (
                      <button
                        onClick={() => onAction(token, "view")}
                        className="rounded-lg px-3 py-1.5 text-xs hover:bg-gray-100"
                      >
                        View
                      </button>
                    )}

                    {canCancel(token) && (
                      <button
                        disabled={!!busyId}
                        onClick={() => onAction(token, "cancel")}
                        className="rounded-lg px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
