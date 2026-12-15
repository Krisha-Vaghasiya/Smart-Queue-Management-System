
import { useCallback, useEffect, useState } from 'react';
import { Bell, CheckCheck, RefreshCw } from 'lucide-react';

import {
  listNotifications,
  markRead,
  markAllRead,
} from '../../services/notificationService';

const formatDateTime = (date) => {
  if (!date) return '—';

  return new Date(date).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export default function PatientNotifications() {
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async (manual = false) => {
    if (manual) setRefreshing(true);

    try {
      setError('');

      const response = await listNotifications();

      const list = Array.isArray(response)
        ? response
        : Array.isArray(response?.data)
          ? response.data
          : [];

      setNotes(list);
    } catch (err) {
      console.error('Failed to load notifications:', err);

      setError(
        err.response?.data?.message ||
        'Unable to load notifications. Please try again.'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleMarkRead = async (note) => {
    if (note.isRead) return;

    const id = note._id || note.id;

    // Optimistic update
    setNotes((list) =>
      list.map((item) =>
        (item._id || item.id) === id
          ? { ...item, isRead: true }
          : item
      )
    );

    try {
      await markRead(id);
    } catch (err) {
      console.error('Failed to mark notification as read:', err);

      // Restore unread state if API request fails
      setNotes((list) =>
        list.map((item) =>
          (item._id || item.id) === id
            ? { ...item, isRead: false }
            : item
        )
      );

      alert(
        err.response?.data?.message ||
        'Unable to mark notification as read.'
      );
    }
  };

  const handleMarkAll = async () => {
    if (unread === 0) return;

    setMarkingAll(true);

    try {
      await markAllRead();

      setNotes((list) =>
        list.map((note) => ({ ...note, isRead: true }))
      );
    } catch (err) {
      console.error('Failed to mark all notifications as read:', err);

      alert(
        err.response?.data?.message ||
        'Unable to mark all notifications as read.'
      );

      await load();
    } finally {
      setMarkingAll(false);
    }
  };

  const unread = notes.filter((note) => !note.isRead).length;

  return (
    <div className="mx-auto max-w-3xl space-y-6">

      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Notifications
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            {unread > 0
              ? `${unread} unread update${unread > 1 ? 's' : ''}`
              : 'You are all caught up.'}
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => load(true)}
            disabled={refreshing}
            className="inline-flex items-center rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw
              className={`mr-2 h-4 w-4 ${
                refreshing ? 'animate-spin' : ''
              }`}
            />
            Refresh
          </button>

          <button
            onClick={handleMarkAll}
            disabled={!unread || markingAll}
            className="inline-flex items-center rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <CheckCheck className="mr-2 h-4 w-4" />
            {markingAll ? 'Updating...' : 'Mark all read'}
          </button>
        </div>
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

      {/* Loading */}
      {loading ? (
        <div className="h-40 animate-pulse rounded-2xl border border-slate-200 bg-white" />
      ) : notes.length === 0 ? (
        /* Empty State */
        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center">
          <Bell className="mx-auto h-12 w-12 text-slate-400" />

          <h2 className="mt-4 text-lg font-bold text-slate-900">
            No notifications
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            Booking confirmations and queue updates will appear here.
          </p>
        </div>
      ) : (
        /* Notification List */
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          {notes.map((note) => (
            <button
              key={note._id || note.id}
              onClick={() => handleMarkRead(note)}
              disabled={note.isRead}
              className={`flex w-full gap-3 border-b border-slate-100 px-5 py-4 text-left transition-colors last:border-0 hover:bg-slate-50 ${
                !note.isRead ? 'bg-blue-50/40' : ''
              }`}
            >
              {/* Read / Unread Indicator */}
              <span
                className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                  note.isRead ? 'bg-slate-300' : 'bg-blue-600'
                }`}
              />

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <p className="text-sm font-bold text-slate-900">
                    {note.title}
                  </p>

                  <p className="text-xs text-slate-500">
                    {formatDateTime(note.sentAt || note.createdAt)}
                  </p>
                </div>

                <p className="mt-1 text-sm leading-relaxed text-slate-600">
                  {note.message}
                </p>

                {note.tokenId && (
                  <span className="mt-2 inline-block rounded bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-600">
                    {note.tokenId}
                  </span>
                )}

                {!note.isRead && (
                  <p className="mt-2 text-xs font-semibold text-blue-600">
                    Click to mark as read
                  </p>
                )}
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
