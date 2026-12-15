
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  RefreshCw,
  Ticket,
  Clock,
  Users,
  Stethoscope,
  CheckCircle2,
  XCircle,
} from 'lucide-react';

import {
  myQueue,
  updateTokenStatus,
} from '../../services/tokenService';

const ACTIVE = ['waiting', 'in_progress'];

const formatDate = (date) => {
  if (!date) return '—';

  return new Date(date).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const getStatusStyle = (status) => {
  const styles = {
    waiting: 'bg-amber-100 text-amber-700',
    in_progress: 'bg-blue-100 text-blue-700',
    completed: 'bg-green-100 text-green-700',
    cancelled: 'bg-gray-100 text-gray-600',
    missed: 'bg-red-100 text-red-700',
  };

  return styles[status] || 'bg-gray-100 text-gray-600';
};

const getStatusLabel = (status) => {
  const labels = {
    waiting: 'Waiting',
    in_progress: 'In Consultation',
    completed: 'Completed',
    cancelled: 'Cancelled',
    missed: 'Missed',
  };

  return labels[status] || status;
};

const getArrivalStatusLabel = (status) => {
  const labels = {
    on_time: 'Arrived On Time',
    late_preserved: 'Late Arrival — Position Preserved',
    missed_turn: 'Missed Turn',
    rejoined: 'Rejoined Queue',
  };

  return labels[status] || '';
};

const getArrivalStatusStyle = (status) => {
  const styles = {
    on_time: 'bg-green-50 text-green-700',
    late_preserved: 'bg-amber-50 text-amber-800',
    missed_turn: 'bg-red-50 text-red-700',
    rejoined: 'bg-blue-50 text-blue-700',
  };

  return styles[status] || 'bg-gray-50 text-gray-600';
};

export default function PatientQueue() {
  const [tokens, setTokens] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async (manual = false) => {
    if (manual) setRefreshing(true);

    try {
      setError('');

      const response = await myQueue();

      // Support both a direct array and an API response with a data property.
      const list = Array.isArray(response)
        ? response
        : Array.isArray(response?.data)
          ? response.data
          : [];

      setTokens(list);
    } catch (err) {
      console.error('Failed to load patient queue:', err);
      setError(
        err.response?.data?.message || 'Unable to load your queue. Please try again.'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();

    const intervalId = setInterval(() => {
      load();
    }, 30000);

    return () => clearInterval(intervalId);
  }, [load]);

  const cancel = async (token) => {
    const confirmed = window.confirm(
      `Are you sure you want to cancel token ${token.tokenId}?`
    );

    if (!confirmed) return;

    setBusyId(token._id);

    try {
      await updateTokenStatus(token._id, 'cancel');
      await load();
    } catch (err) {
      alert(
        err.response?.data?.message || 'Unable to cancel this token.'
      );
    } finally {
      setBusyId(null);
    }
  };

  const active = tokens
    .filter((token) => ACTIVE.includes(token.status))
    .sort(
      (a, b) => (a.queuePosition || 99) - (b.queuePosition || 99)
    );

  const past = tokens.filter(
    (token) => !ACTIVE.includes(token.status)
  );

  const getDoctorName = (token) =>
    token.doctorId?.name || token.doctorName || 'Doctor';

  const getDepartmentName = (token) =>
    token.departmentId?.name || token.departmentName || 'Department';

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl">
        <h1 className="text-2xl font-bold text-slate-900">My Queue</h1>
        <p className="mt-2 text-sm text-slate-500">
          Loading your tokens...
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            My Queue
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Track your token, queue position and estimated waiting time.
          </p>
        </div>

        <button
          onClick={() => load(true)}
          disabled={refreshing}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw
            className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`}
          />
          Refresh Status
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
          <button
            onClick={() => load(true)}
            className="ml-2 font-semibold underline"
          >
            Try again
          </button>
        </div>
      )}

      {!error && active.length === 0 && past.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center">
          <Ticket className="mx-auto h-12 w-12 text-slate-400" />

          <h2 className="mt-4 text-lg font-bold text-slate-900">
            No tokens yet
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            Book a token to track your place in the queue.
          </p>

          <Link
            to="/patient/book"
            className="mt-5 inline-flex rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Book Token
          </Link>
        </div>
      ) : (
        <>
          {/* Active Tokens */}
          <div className="space-y-4">
            {active.map((token) => (
              <div
                key={token._id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                {token.status === 'in_progress' && (
                  <div className="mb-4 flex items-center gap-2 rounded-xl bg-blue-50 px-4 py-3 text-sm font-semibold text-blue-700">
                    <Stethoscope className="h-4 w-4" />
                    Your consultation has started. Please proceed to{' '}
                    {getDepartmentName(token)}.
                  </div>
                )}

               {token.arrivalStatus && (
                <div
                  className={`mb-4 rounded-xl px-4 py-3 text-sm font-medium ${getArrivalStatusStyle(token.arrivalStatus)}`}
                >
                  {getArrivalStatusLabel(token.arrivalStatus)}

                  {token.arrivalStatus === 'late_preserved' &&
                    ' — Your original queue position was preserved because you arrived within the 30-minute grace period.'}

                  {token.arrivalStatus === 'rejoined' &&
                    ' — You have been added to the end of the queue.'}

                  {token.arrivalStatus === 'on_time' &&
                    ' — Your arrival has been recorded successfully.'}
                </div>
              )}

                {token.lateArrivalPriority && (
                  <div className="mb-4 rounded-xl bg-orange-50 px-4 py-3 text-sm text-orange-800">
                    Your late arrival priority has been applied. Emergency
                    patients are still served first.
                  </div>
                )}

                {/* Token Information */}
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Token
                    </p>

                    <p className="mt-1 text-3xl font-extrabold text-blue-600">
                      {token.tokenId}
                    </p>

                    <p className="mt-1 text-sm text-slate-500">
                      {getDoctorName(token)} · {getDepartmentName(token)}
                    </p>
                  </div>

                  <span
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold ${getStatusStyle(token.status)}`}
                  >
                    {getStatusLabel(token.status)}
                  </span>
                </div>

                {/* Queue Details */}
                <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  <Stat
                    icon={Users}
                    label="Queue Position"
                    value={token.queuePosition ?? '—'}
                  />

                  <Stat
                    icon={Clock}
                    label="Estimated Wait"
                    value={
                      token.status === 'in_progress' ||
                      token.estimatedWaitingTime === 0
                        ? 'Now'
                        : `${token.estimatedWaitingTime ?? '—'} min`
                    }
                  />

                  <Stat
                    label="Appointment Date"
                    value={formatDate(token.appointmentDate)}
                  />
                </div>

                {/* Queue Progress */}
                <div className="mt-5">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>Queue progress</span>
                    <span>
                      {token.status === 'in_progress'
                        ? 'Your consultation is in progress'
                        : `${Math.max((token.queuePosition || 1) - 1, 0)} patients ahead of you`}
                    </span>
                  </div>

                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full transition-all ${
                        token.status === 'in_progress'
                          ? 'bg-green-500'
                          : 'bg-blue-600'
                      }`}
                      style={{
                        width:
                          token.status === 'in_progress'
                            ? '100%'
                            : `${Math.max(5, 100 / Math.max(token.queuePosition || 1, 1))}%`,
                      }}
                    />
                  </div>
                </div>

                {/* Symptoms */}
                {token.symptoms && (
                  <p className="mt-4 rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-600">
                    <span className="font-semibold text-slate-800">
                      Symptoms:
                    </span>{' '}
                    {token.symptoms}
                  </p>
                )}

                {/* Cancel Token */}
                <div className="mt-4 flex justify-end">
                  <button
                    onClick={() => cancel(token)}
                    disabled={busyId === token._id}
                    className="rounded-lg px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                  >
                    {busyId === token._id
                      ? 'Cancelling...'
                      : 'Cancel Token'}
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Past Tokens */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <h2 className="border-b border-slate-200 px-5 py-4 font-bold text-slate-900">
              Past Tokens
            </h2>

            {past.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-slate-500">
                No past tokens yet.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {past.map((token) => (
                  <div
                    key={token._id}
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"
                  >
                    <div className="flex items-center gap-3">
                      {token.status === 'completed' ? (
                        <CheckCircle2 className="h-5 w-5 text-green-600" />
                      ) : (
                        <XCircle className="h-5 w-5 text-slate-400" />
                      )}

                      <div>
                        <p className="text-sm font-semibold text-slate-800">
                          {token.tokenId} · {getDoctorName(token)}
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          {formatDate(token.appointmentDate)} ·{' '}
                          {getDepartmentName(token)}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(token.status)}`}
                    >
                      {getStatusLabel(token.status)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

function Stat({ icon: Icon, label, value }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-3">
      <p className="flex items-center gap-1 text-xs text-slate-500">
        {Icon && <Icon className="h-3.5 w-3.5" />}
        {label}
      </p>

      <p className="mt-1 text-sm font-bold text-slate-900">
        {value}
      </p>
    </div>
  );
}
