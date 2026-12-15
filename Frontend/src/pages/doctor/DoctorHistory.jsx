
import { useMemo, useState } from "react";
import useDoctorQueue from "../../hooks/useDoctorQueue";

function formatDate(date) {
  if (!date) return "—";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function StatusBadge({ status }) {
  const styles = {
    completed: "bg-green-100 text-green-700",
    cancelled: "bg-gray-100 text-gray-600",
  };

  return (
    <span
      className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
        styles[status] || "bg-gray-100 text-gray-600"
      }`}
    >
      {status?.replace("_", " ") || "Unknown"}
    </span>
  );
}

export default function DoctorHistory() {
  const { tokens, loading, error } = useDoctorQueue();

  const [date, setDate] = useState("");
  const [status, setStatus] = useState("all");

  const rows = useMemo(() => {
    return tokens
      .filter((token) =>
        ["completed", "cancelled"].includes(token.status)
      )
      .filter((token) =>
        date
          ? String(token.appointmentDate).slice(0, 10) === date
          : true
      )
      .filter((token) =>
        status === "all" ? true : token.status === status
      )
      .sort(
        (a, b) =>
          new Date(b.appointmentDate) -
          new Date(a.appointmentDate)
      );
  }, [tokens, date, status]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          History
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          Previous appointments and completed consultations.
        </p>
      </div>

      {/* Filters */}
      <div className="grid gap-4 rounded-2xl border border-gray-200 bg-white p-5 sm:grid-cols-3">
        <div>
          <label
            htmlFor="history-date"
            className="mb-2 block text-sm font-medium text-gray-700"
          >
            Date
          </label>

          <input
            id="history-date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full rounded-xl border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <div>
          <label
            htmlFor="history-status"
            className="mb-2 block text-sm font-medium text-gray-700"
          >
            Status
          </label>

          <select
            id="history-status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          >
            <option value="all">All</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        <div className="flex items-end">
          <p className="text-sm text-gray-500">
            <span className="font-semibold text-gray-900">
              {rows.length}
            </span>{" "}
            record{rows.length === 1 ? "" : "s"}
          </p>
        </div>
      </div>

      {/* History Table */}
      {loading ? (
        <div className="h-48 animate-pulse rounded-2xl border border-gray-200 bg-gray-100" />
      ) : error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600">
          {error}
        </div>
      ) : rows.length === 0 ? (
        <div className="rounded-2xl border border-gray-200 bg-white px-5 py-12 text-center">
          <h2 className="font-semibold text-gray-900">
            No history found
          </h2>
          <p className="mt-2 text-sm text-gray-500">
            Completed and cancelled tokens will be listed here.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-gray-200 bg-white">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500">
                <th className="px-4 py-3 font-semibold">Patient</th>
                <th className="px-4 py-3 font-semibold">Token</th>
                <th className="px-4 py-3 font-semibold">Date</th>
                <th className="px-4 py-3 font-semibold">Duration</th>
                <th className="px-4 py-3 font-semibold">Status</th>
              </tr>
            </thead>

            <tbody>
              {rows.map((token) => (
                <tr
                  key={token._id}
                  className="border-b border-gray-100 last:border-0 hover:bg-gray-50"
                >
                  <td className="px-4 py-3 font-medium text-gray-900">
                    {token.patientId?.fullName || "Unknown patient"}
                  </td>

                  <td className="px-4 py-3 font-semibold text-blue-600">
                    {token.tokenId}
                  </td>

                  <td className="px-4 py-3 text-gray-500">
                    {formatDate(token.appointmentDate)}
                  </td>

                  <td className="px-4 py-3 text-gray-500">
                    {token.consultationDuration
                      ? `${token.consultationDuration} min`
                      : "—"}
                  </td>

                  <td className="px-4 py-3">
                    <StatusBadge status={token.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
