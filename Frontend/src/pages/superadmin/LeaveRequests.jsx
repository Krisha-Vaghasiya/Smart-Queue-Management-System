
import { useEffect, useState } from "react";
import {
  CalendarDays,
  CheckCircle2,
  XCircle,
  Clock,
  Loader2,
  RefreshCw,
  ClipboardCheck,
} from "lucide-react";

import {
  listLeaveRequests,
  reviewLeaveRequest,
} from "../../services/scheduleService";

function StatusBadge({ status }) {
  const styles = {
    pending: "bg-amber-50 text-amber-700",
    approved: "bg-green-50 text-green-700",
    rejected: "bg-red-50 text-red-700",
  };

  const labels = {
    pending: "Pending",
    approved: "Approved",
    rejected: "Rejected",
  };

  return (
    <span
      className={`rounded-full px-3 py-1 text-xs font-semibold ${
        styles[status] || styles.pending
      }`}
    >
      {labels[status] || status}
    </span>
  );
}

function StatCard({ icon: Icon, label, value, color }) {
  const colors = {
    blue: "bg-blue-50 text-blue-600",
    amber: "bg-amber-50 text-amber-600",
    green: "bg-green-50 text-green-600",
    red: "bg-red-50 text-red-600",
  };

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-4">
      <div
        className={`mb-3 flex h-10 w-10 items-center justify-center rounded-xl ${colors[color]}`}
      >
        <Icon size={20} />
      </div>

      <p className="text-sm text-gray-500">{label}</p>

      <p className="mt-1 text-2xl font-bold text-gray-900">
        {value}
      </p>
    </div>
  );
}

const formatDate = (date) => {
  if (!date) return "—";

  return new Date(`${date}T00:00:00.000Z`).toLocaleDateString(
    "en-IN",
    {
      timeZone: "UTC",
      day: "numeric",
      month: "long",
      year: "numeric",
    }
  );
};

const formatSubmittedDate = (date) => {
  if (!date) return "—";

  return new Date(date).toLocaleDateString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

export default function LeaveRequests() {
  const [requests, setRequests] = useState([]);
  const [filter, setFilter] = useState("all");

  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadRequests = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await listLeaveRequests();

      setRequests(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Leave requests loading error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to load leave requests"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRequests();
  }, []);

  // Filter requests by approval status.
  const filteredRequests = requests.filter((request) => {
    if (filter === "all") return true;
    return request.approvalStatus === filter;
  });

  const count = (status) =>
    requests.filter(
      (request) => request.approvalStatus === status
    ).length;

  // Approve or reject a pending request.
  const handleReview = async (leave, approvalStatus) => {
    const action =
      approvalStatus === "approved" ? "approve" : "reject";

    const confirmed = window.confirm(
      `Are you sure you want to ${action} this leave request?`
    );

    if (!confirmed) return;

    const reviewNote = window.prompt(
      "Enter an optional review note:",
      ""
    );

    if (reviewNote === null) return;

    setError("");
    setSuccess("");

    try {
      setBusyId(leave._id);

      const response = await reviewLeaveRequest(leave._id, {
        approvalStatus,
        reviewNote: reviewNote.trim(),
      });

      setSuccess(
        response.message ||
          `Leave request ${action}d successfully`
      );

      await loadRequests();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          `Unable to ${action} leave request`
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">

      {/* Heading */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Doctor Leave Requests
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Review and manage leave requests submitted by doctors.
          </p>
        </div>

        <button
          type="button"
          onClick={loadRequests}
          disabled={loading}
          className="flex items-center gap-2 rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
        >
          <RefreshCw
            size={17}
            className={loading ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {/* Error and success messages */}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          {success}
        </div>
      )}

      {/* Statistics */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          icon={ClipboardCheck}
          label="Total Requests"
          value={loading ? "—" : requests.length}
          color="blue"
        />

        <StatCard
          icon={Clock}
          label="Pending"
          value={loading ? "—" : count("pending")}
          color="amber"
        />

        <StatCard
          icon={CheckCircle2}
          label="Approved"
          value={loading ? "—" : count("approved")}
          color="green"
        />

        <StatCard
          icon={XCircle}
          label="Rejected"
          value={loading ? "—" : count("rejected")}
          color="red"
        />
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        {[
          { value: "all", label: "All Requests" },
          { value: "pending", label: "Pending" },
          { value: "approved", label: "Approved" },
          { value: "rejected", label: "Rejected" },
        ].map((item) => (
          <button
            key={item.value}
            type="button"
            onClick={() => setFilter(item.value)}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
              filter === item.value
                ? "bg-blue-600 text-white"
                : "border border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Leave Requests */}
      <section className="rounded-2xl border border-gray-200 bg-white">

        <div className="border-b border-gray-200 px-5 py-4">
          <h2 className="font-bold text-gray-900">
            Leave Request List
          </h2>

          <p className="mt-1 text-xs text-gray-500">
            {filteredRequests.length} request(s) found
          </p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2 p-10 text-sm text-gray-500">
            <Loader2 className="h-5 w-5 animate-spin" />
            Loading leave requests...
          </div>
        ) : filteredRequests.length === 0 ? (
          <div className="p-10 text-center">
            <CalendarDays className="mx-auto h-10 w-10 text-gray-300" />

            <p className="mt-3 font-semibold text-gray-700">
              No leave requests found
            </p>

            <p className="mt-1 text-sm text-gray-500">
              There are no requests in this category.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {filteredRequests.map((leave) => {
              const doctor =
                leave.doctorId &&
                typeof leave.doctorId === "object"
                  ? leave.doctorId
                  : {};

              const department =
                leave.departmentId &&
                typeof leave.departmentId === "object"
                  ? leave.departmentId
                  : {};

              const isBusy = busyId === leave._id;

              return (
                <div
                  key={leave._id}
                  className="p-5"
                >
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">

                    {/* Doctor and leave details */}
                    <div className="min-w-0 flex-1">

                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-bold text-gray-900">
                          {doctor.name || "Doctor"}
                        </h3>

                        <StatusBadge
                          status={leave.approvalStatus}
                        />
                      </div>

                      <p className="mt-1 text-xs text-gray-500">
                        {doctor.specialization || "Specialization not available"}
                        {" · "}
                        {department.name || "Department"}
                      </p>

                      <div className="mt-4 grid gap-3 sm:grid-cols-2">

                        <div>
                          <p className="text-xs text-gray-500">
                            Leave Date
                          </p>

                          <p className="mt-1 text-sm font-semibold text-gray-800">
                            {formatDate(leave.leaveDate)}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs text-gray-500">
                            Leave Duration
                          </p>

                          <p className="mt-1 text-sm font-semibold text-gray-800">
                            {leave.leaveDuration === "half_day"
                              ? "Half Day"
                              : "Full Day"}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs text-gray-500">
                            Submitted On
                          </p>

                          <p className="mt-1 text-sm font-medium text-gray-700">
                            {formatSubmittedDate(leave.createdAt)}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs text-gray-500">
                            Reason
                          </p>

                          <p className="mt-1 text-sm font-medium text-gray-700">
                            {leave.reason || "No reason provided"}
                          </p>
                        </div>

                      </div>

                      {leave.reviewNote && (
                        <div className="mt-4 rounded-lg bg-gray-50 p-3">
                          <p className="text-xs font-semibold text-gray-700">
                            Review Note
                          </p>

                          <p className="mt-1 text-sm text-gray-600">
                            {leave.reviewNote}
                          </p>
                        </div>
                      )}

                      {leave.reviewedAt && (
                        <p className="mt-2 text-xs text-gray-500">
                          Reviewed on:{" "}
                          {formatSubmittedDate(leave.reviewedAt)}
                        </p>
                      )}
                    </div>

                    {/* Actions */}
                    {leave.approvalStatus === "pending" && (
                      <div className="flex shrink-0 gap-2 sm:flex-col">

                        <button
                          type="button"
                          onClick={() =>
                            handleReview(leave, "approved")
                          }
                          disabled={isBusy}
                          className="flex items-center justify-center gap-2 rounded-lg bg-green-600 px-3 py-2 text-sm font-semibold text-white hover:bg-green-700 disabled:opacity-50"
                        >
                          {isBusy ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <CheckCircle2 size={16} />
                          )}

                          Approve
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            handleReview(leave, "rejected")
                          }
                          disabled={isBusy}
                          className="flex items-center justify-center gap-2 rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                        >
                          <XCircle size={16} />
                          Reject
                        </button>

                      </div>
                    )}

                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
