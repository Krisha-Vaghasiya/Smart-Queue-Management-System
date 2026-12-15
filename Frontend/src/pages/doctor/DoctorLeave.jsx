
import { useEffect, useState } from "react";
import {
  CalendarDays,
  Plus,
  Trash2,
  Loader2,
  Clock,
  CalendarCheck,
} from "lucide-react";

import {
  listDoctorLeaves,
  createDoctorLeave,
  deleteDoctorLeave,
} from "../../services/scheduleService";

// Status badge
function StatusBadge({ status }) {
  const styles = {
    pending: "bg-amber-50 text-amber-700",
    approved: "bg-green-50 text-green-700",
    rejected: "bg-red-50 text-red-700",
  };

  const labels = {
    pending: "Pending Approval",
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

export default function DoctorLeave() {
  const [leaves, setLeaves] = useState([]);
  const [leaveDate, setLeaveDate] = useState("");
  const [leaveDuration, setLeaveDuration] = useState("full_day");
  const [reason, setReason] = useState("");

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const today = new Date().toLocaleDateString("en-CA", {
    timeZone: "Asia/Kolkata",
  });

  const loadLeaves = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await listDoctorLeaves();
      setLeaves(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load leave requests"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLeaves();
  }, []);

  // Handle older leave records that do not have approvalStatus.
  const getLeaveStatus = (leave) =>
    leave.approvalStatus || (leave.isActive ? "approved" : "pending");

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!leaveDate) {
      setError("Please select a leave date");
      return;
    }

    if (leaveDate < today) {
      setError("Past dates cannot be submitted as leave");
      return;
    }

    try {
      setSubmitting(true);

      const response = await createDoctorLeave({
        leaveDate,
        leaveDuration,
        reason: reason.trim(),
      });

      if (response.leave) {
        setLeaves((previous) => [
          ...previous,
          response.leave,
        ]);
      }

      setLeaveDate("");
      setLeaveDuration("full_day");
      setReason("");

      setSuccess(
        "Leave request submitted successfully. Waiting for Super Admin approval."
      );
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to submit leave request"
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Doctors can withdraw pending requests only.
  const handleDelete = async (leave) => {
    if (getLeaveStatus(leave) !== "pending") {
      return;
    }

    const confirmed = window.confirm(
      "Are you sure you want to withdraw this pending leave request?"
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      setDeletingId(leave._id);

      await deleteDoctorLeave(leave._id);

      setLeaves((previous) =>
        previous.filter((item) => item._id !== leave._id)
      );

      setSuccess("Leave request withdrawn successfully");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to withdraw leave request"
      );
    } finally {
      setDeletingId(null);
    }
  };

  const upcomingLeaves = leaves
    .filter((leave) => leave.leaveDate >= today)
    .sort((a, b) => a.leaveDate.localeCompare(b.leaveDate));

  const pastLeaves = leaves
    .filter((leave) => leave.leaveDate < today)
    .sort((a, b) => b.leaveDate.localeCompare(a.leaveDate));

  const formatDate = (date) =>
    new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });

  const getDurationLabel = (leave) =>
    leave.leaveDuration === "half_day" ? "Half Day" : "Full Day";

  return (
    <div className="max-w-4xl">
      <h1 className="text-2xl font-bold text-gray-800">
        Leave Management
      </h1>

      <p className="mt-1 text-sm text-gray-500">
        Submit leave requests and track their approval status.
      </p>

      {/* Submit Leave */}
      <div className="mt-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <CalendarDays className="h-5 w-5" />
          </div>

          <div>
            <h2 className="font-bold text-gray-800">
              Submit Leave Request
            </h2>

            <p className="text-xs text-gray-500">
              Your request must be approved by Super Admin.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {/* Leave Date */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700">
              Leave Date
            </label>

            <input
              type="date"
              min={today}
              value={leaveDate}
              onChange={(e) => setLeaveDate(e.target.value)}
              className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              required
            />
          </div>

          {/* Leave Duration */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700">
              Leave Duration
            </label>

            <select
              value={leaveDuration}
              onChange={(e) => setLeaveDuration(e.target.value)}
              className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            >
              <option value="full_day">Full Day</option>
              <option value="half_day">Half Day</option>
            </select>

            <p className="mt-1 text-xs text-gray-500">
              Under the current hospital policy, approval of either
              duration cancels all active tokens for that date.
            </p>
          </div>

          {/* Reason */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700">
              Reason (Optional)
            </label>

            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Enter reason for leave"
              rows={3}
              className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          {error && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
              {error}
            </p>
          )}

          {success && (
            <p className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">
              {success}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Plus className="h-4 w-4" />
            )}

            {submitting ? "Submitting..." : "Submit Leave Request"}
          </button>
        </form>
      </div>

      {/* Upcoming Leaves */}
      <div className="mt-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="mb-5 flex items-center gap-3">
          <CalendarCheck className="h-5 w-5 text-blue-600" />

          <div>
            <h2 className="font-bold text-gray-800">
              Upcoming Leave Requests
            </h2>

            <p className="text-xs text-gray-500">
              {upcomingLeaves.length} upcoming request(s)
            </p>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center gap-2 py-6 text-sm text-gray-500">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading leaves...
          </div>
        ) : upcomingLeaves.length === 0 ? (
          <p className="rounded-xl bg-gray-50 p-5 text-center text-sm text-gray-500">
            No upcoming leave requests.
          </p>
        ) : (
          <div className="space-y-3">
            {upcomingLeaves.map((leave) => {
              const status = getLeaveStatus(leave);

              return (
                <div
                  key={leave._id}
                  className="rounded-xl border border-gray-200 bg-gray-50 p-4"
                >
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                    <div>
                      <p className="font-semibold text-gray-800">
                        {formatDate(leave.leaveDate)}
                      </p>

                      <p className="mt-1 text-xs text-gray-600">
                        Duration: {getDurationLabel(leave)}
                      </p>

                      <p className="mt-1 text-xs text-gray-500">
                        {leave.reason || "No reason provided"}
                      </p>
                    </div>

                    <StatusBadge status={status} />
                  </div>

                  {leave.reviewNote && (
                    <div className="mt-3 rounded-lg border border-gray-200 bg-white p-3">
                      <p className="text-xs font-semibold text-gray-700">
                        Super Admin Review Note
                      </p>

                      <p className="mt-1 text-sm text-gray-600">
                        {leave.reviewNote}
                      </p>
                    </div>
                  )}

                  {status === "pending" && (
                    <button
                      type="button"
                      onClick={() => handleDelete(leave)}
                      disabled={deletingId === leave._id}
                      className="mt-3 flex items-center justify-center gap-2 rounded-lg border border-red-200 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                    >
                      {deletingId === leave._id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Trash2 className="h-4 w-4" />
                      )}

                      Withdraw Request
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Past Leaves */}
      <div className="mt-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="mb-5 flex items-center gap-3">
          <Clock className="h-5 w-5 text-gray-500" />

          <div>
            <h2 className="font-bold text-gray-800">
              Past Leaves
            </h2>

            <p className="text-xs text-gray-500">
              {pastLeaves.length} past leave(s)
            </p>
          </div>
        </div>

        {loading ? (
          <p className="py-4 text-sm text-gray-500">
            Loading leaves...
          </p>
        ) : pastLeaves.length === 0 ? (
          <p className="rounded-xl bg-gray-50 p-5 text-center text-sm text-gray-500">
            No past leave records.
          </p>
        ) : (
          <div className="space-y-3">
            {pastLeaves.map((leave) => (
              <div
                key={leave._id}
                className="rounded-xl border border-gray-200 bg-gray-50 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold text-gray-700">
                      {formatDate(leave.leaveDate)}
                    </p>

                    <p className="mt-1 text-xs text-gray-500">
                      Duration: {getDurationLabel(leave)}
                    </p>

                    <p className="mt-1 text-xs text-gray-500">
                      {leave.reason || "No reason provided"}
                    </p>
                  </div>

                  <StatusBadge status={getLeaveStatus(leave)} />
                </div>

                {leave.reviewNote && (
                  <p className="mt-3 rounded-lg bg-white p-3 text-sm text-gray-600">
                    Review note: {leave.reviewNote}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
