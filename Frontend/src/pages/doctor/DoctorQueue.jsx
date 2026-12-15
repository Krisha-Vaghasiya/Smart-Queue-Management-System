
import { useState } from "react";
import {
  RefreshCw,
  PlayCircle,
  CalendarDays,
  Clock,
} from "lucide-react";

import useDoctorQueue from "../../hooks/useDoctorQueue";
import { updateTokenStatus } from "../../services/tokenService";
import TokenTable from "../../components/queue/TokenTable";
import TokenDetailDialog from "../../components/queue/TokenDetailDialog";

export default function DoctorQueue() {
  const {
    doctor,
    tokens,
    today,
    loading,
    error: queueError,
    reload,
  } = useDoctorQueue();

  const [busyId, setBusyId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [pending, setPending] = useState(null);
  const [error, setError] = useState("");

  // Today's appointments
  const todays = tokens
    .filter(
      (token) =>
        String(token.appointmentDate).slice(0, 10) === today
    )
    .sort(
      (a, b) =>
        (a.queuePosition || 999) - (b.queuePosition || 999)
    );

  // All future appointments, including their current statuses
  const upcoming = tokens
    .filter(
      (token) =>
        String(token.appointmentDate).slice(0, 10) > today
    )
    .sort((a, b) => {
      const dateDifference =
        String(a.appointmentDate).slice(0, 10).localeCompare(
          String(b.appointmentDate).slice(0, 10)
        );

      if (dateDifference !== 0) return dateDifference;

      return new Date(a.createdAt) - new Date(b.createdAt);
    });

  const currentPatient = todays.find(
    (token) => token.status === "in_progress"
  );

  const nextPatient = todays.find(
    (token) => token.status === "waiting"
  );

  const canCallNext = !currentPatient && !!nextPatient;

  const act = async (token, action) => {
    if (action === "view") {
      setDetail(token);
      return;
    }

    if (action === "cancel") {
      setPending(token);
      return;
    }

    try {
      setBusyId(token._id);
      setError("");

      await updateTokenStatus(token._id, action);

      await reload();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Could not update token status."
      );
    } finally {
      setBusyId(null);
    }
  };

  const confirmCancel = async () => {
    if (!pending) return;

    try {
      setBusyId(pending._id);
      setError("");

      await updateTokenStatus(pending._id, "cancel");

      setPending(null);
      await reload();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Could not cancel token."
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-8">

      {/* Today's Queue Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold">
            My Queue
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            {doctor
              ? `${doctor.departmentId?.name || "Department"} · Today's patient queue`
              : "Today's patient queue"}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={reload}
            disabled={loading}
            className="flex items-center rounded-lg border px-4 py-2 text-sm font-semibold hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw
              className={`mr-2 h-4 w-4 ${
                loading ? "animate-spin" : ""
              }`}
            />
            Refresh
          </button>

          <button
            disabled={!canCallNext || !!busyId || loading}
            onClick={() =>
              canCallNext && act(nextPatient, "start")
            }
            className="flex items-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <PlayCircle className="mr-2 h-4 w-4" />
            Call next patient
          </button>
        </div>
      </div>

      {(error || queueError) && (
        <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">
          {error || queueError}
        </div>
      )}

      {/* Today's Queue */}
      <section>
        <div className="mb-4 flex items-center gap-2">
          <Clock className="h-5 w-5 text-blue-600" />

          <h2 className="text-lg font-bold text-gray-900">
            Today's Queue
          </h2>

          <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
            {todays.length}
          </span>
        </div>

        {loading ? (
          <p className="py-8 text-center text-gray-500">
            Loading queue...
          </p>
        ) : !doctor ? (
          <div className="rounded-xl border bg-white p-6 text-center">
            <h2 className="font-semibold">
              No doctor profile linked
            </h2>

            <p className="mt-2 text-sm text-gray-500">
              Ask the administrator to link your account to a doctor record.
            </p>
          </div>
        ) : todays.length === 0 ? (
          <div className="rounded-xl border bg-white p-8 text-center">
            <h2 className="font-semibold">
              No patients today
            </h2>

            <p className="mt-2 text-sm text-gray-500">
              Today's booked tokens will appear here automatically.
            </p>
          </div>
        ) : (
          <TokenTable
            tokens={todays}
            mode="doctor"
            onAction={act}
            busyId={busyId}
          />
        )}
      </section>

      {/* Upcoming Appointments */}
      {doctor && (
        <section>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <CalendarDays className="h-5 w-5 text-blue-600" />

              <h2 className="text-lg font-bold text-gray-900">
                Upcoming Appointments
              </h2>

              <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
                {upcoming.length}
              </span>
            </div>

            <p className="text-xs text-gray-500">
              Future bookings · View only
            </p>
          </div>

          {loading ? (
            <p className="py-8 text-center text-gray-500">
              Loading upcoming appointments...
            </p>
          ) : upcoming.length === 0 ? (
            <div className="rounded-xl border bg-white p-8 text-center">
              <CalendarDays className="mx-auto h-9 w-9 text-gray-300" />

              <h3 className="mt-3 font-semibold text-gray-800">
                No upcoming appointments
              </h3>

              <p className="mt-1 text-sm text-gray-500">
                Future pre-booked patient tokens will appear here.
              </p>
            </div>
          ) : (
            <TokenTable
              tokens={upcoming}
              mode="doctor"
              readOnly={true}
              showDate={true}
            />
          )}
        </section>
      )}

      {/* Token details */}
      <TokenDetailDialog
        token={detail}
        open={!!detail}
        onOpenChange={(open) => !open && setDetail(null)}
      />

      {/* Cancel confirmation */}
      {pending && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => !busyId && setPending(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-lg font-bold">
              Cancel token {pending.tokenId}?
            </h2>

            <p className="mt-2 text-sm text-gray-500">
              The patient will be notified and removed from today's queue.
            </p>

            <div className="mt-6 flex justify-end gap-3">
              <button
                disabled={!!busyId}
                onClick={() => setPending(null)}
                className="rounded-lg border px-4 py-2 text-sm font-semibold"
              >
                Keep token
              </button>

              <button
                disabled={!!busyId}
                onClick={confirmCancel}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
              >
                {busyId ? "Cancelling..." : "Cancel token"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
