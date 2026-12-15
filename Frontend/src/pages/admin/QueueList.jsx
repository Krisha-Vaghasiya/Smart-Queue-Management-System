
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Search,
  ChevronLeft,
  ChevronRight,
  Eye,
  X,
  Ticket,
  RefreshCw,
} from "lucide-react";

import { listDepartments } from "../../services/departmentService";
import { listDoctors } from "../../services/doctorService";
import {
  listTokens,
  updateTokenStatus,
  recordArrival,
} from "../../services/tokenService";

import { todayISO } from "../../utils/qtrack";

const PAGE_SIZE = 10;

const getItems = (response, keys = []) => {
  if (Array.isArray(response)) return response;

  for (const key of keys) {
    if (Array.isArray(response?.[key])) return response[key];
  }

  if (Array.isArray(response?.data)) return response.data;

  return [];
};

const getId = (item) => item?._id || item?.id || "";

const getDepartmentId = (doctor) => {
  const department = doctor?.departmentId;

  return typeof department === "object"
    ? getId(department)
    : department || "";
};

const statusStyles = {
  waiting: "bg-yellow-100 text-yellow-700",
  in_progress: "bg-blue-100 text-blue-700",
  completed: "bg-green-100 text-green-700",
  cancelled: "bg-red-100 text-red-700",
  missed: "bg-gray-100 text-gray-700",
};

const formatStatus = (status = "") =>
  status.replaceAll("_", " ").replace(/\b\w/g, (char) =>
    char.toUpperCase()
  );

const getArrivalLabel = (status) => {
  const labels = {
    on_time: "On Time",
    late_preserved: "Late - Position Preserved",
    missed_turn: "Missed Turn",
    rejoined: "Rejoined",
  };

  return labels[status] || "Not Arrived";
};

const getArrivalStyle = (status) => {
  const styles = {
    on_time: "bg-green-100 text-green-700",
    late_preserved: "bg-amber-100 text-amber-700",
    missed_turn: "bg-red-100 text-red-700",
    rejoined: "bg-blue-100 text-blue-700",
  };

  return styles[status] || "bg-gray-100 text-gray-600";
};

const getPatientName = (token) =>
  token.patientName || token.patientId?.fullName || "—";

const getDoctorName = (token) =>
  token.doctorName || token.doctorId?.name || "—";

const getDepartmentName = (token) =>
  token.departmentName || token.departmentId?.name || "—";

export default function QueueList() {
  const [tokens, setTokens] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [doctors, setDoctors] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const [filters, setFilters] = useState({
    departmentId: "all",
    doctorId: "all",
    status: "all",
    date: todayISO(),
  });

  const [page, setPage] = useState(0);
  const [selectedToken, setSelectedToken] = useState(null);
  const [arrivalToken, setArrivalToken] = useState(null);
  const [cancelToken, setCancelToken] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Load departments and doctors.
  useEffect(() => {
    const loadOptions = async () => {
      try {
        const [departmentResponse, doctorResponse] = await Promise.all([
          listDepartments(),
          listDoctors(),
        ]);

        setDepartments(
          getItems(departmentResponse, ["departments", "items"])
        );

        setDoctors(
          getItems(doctorResponse, ["doctors", "items"])
        );
      } catch (err) {
        console.error("Failed to load departments and doctors:", err);
      }
    };

    loadOptions();
  }, []);

  // Load queue tokens.
  const load = useCallback(async (manual = false) => {
    try {
      if (manual) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const query = {};

      if (filters.departmentId !== "all") {
        query.departmentId = filters.departmentId;
      }

      if (filters.doctorId !== "all") {
        query.doctorId = filters.doctorId;
      }

      if (filters.status !== "all") {
        query.status = filters.status;
      }

      if (filters.date) {
        query.date = filters.date;
      }

      const response = await listTokens(query);

      setTokens(getItems(response, ["tokens", "items"]));
    } catch (err) {
      console.error("Failed to load tokens:", err);

      setError(
        err.response?.data?.message || "Unable to load queue tokens."
      );

      setTokens([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [filters]);

  useEffect(() => {
    load();
    setPage(0);
  }, [load]);

  // Search tokens.
  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return tokens;

    return tokens.filter((token) =>
      `${getPatientName(token)} ${token.tokenId || ""} ${getDoctorName(token)}`
        .toLowerCase()
        .includes(query)
    );
  }, [tokens, search]);

  const pages = Math.max(
    1,
    Math.ceil(filtered.length / PAGE_SIZE)
  );

  const current = filtered.slice(
    page * PAGE_SIZE,
    page * PAGE_SIZE + PAGE_SIZE
  );

  // Cancel token.
  const confirmCancel = async () => {
    if (!cancelToken) return;

    try {
      setActionLoading(true);
      setError("");

      await updateTokenStatus(getId(cancelToken), "cancel");

      setCancelToken(null);
      await load(true);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to cancel this token."
      );
    } finally {
      setActionLoading(false);
    }
  };

  // Check in a patient or rejoin a missed patient.
  const confirmArrival = async () => {
    if (!arrivalToken) return;

    const action =
      arrivalToken.status === "missed" ? "rejoin" : "checkin";

    try {
      setActionLoading(true);
      setError("");

      await recordArrival(getId(arrivalToken), {
        action,
        ...(action === "checkin"
          ? { arrivalAt: new Date().toISOString() }
          : {}),
      });

      setArrivalToken(null);
      await load(true);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to update patient arrival."
      );
    } finally {
      setActionLoading(false);
    }
  };

  const selectedDepartmentDoctors = doctors.filter(
    (doctor) =>
      filters.departmentId === "all" ||
      getDepartmentId(doctor) === filters.departmentId
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Queue List
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            View and manage all hospital tokens and patient arrivals.
          </p>
        </div>

        <button
          onClick={() => load(true)}
          disabled={refreshing}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw
            className={`h-4 w-4 ${
              refreshing ? "animate-spin" : ""
            }`}
          />
          Refresh
        </button>
      </div>

      {/* Filters */}
      <div className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-2 xl:grid-cols-5">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">
            Search
          </label>

          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0);
              }}
              placeholder="Patient or token ID"
              className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">
            Department
          </label>

          <select
            value={filters.departmentId}
            onChange={(e) => {
              setFilters((current) => ({
                ...current,
                departmentId: e.target.value,
                doctorId: "all",
              }));
              setPage(0);
            }}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
          >
            <option value="all">All Departments</option>

            {departments.map((department) => (
              <option key={getId(department)} value={getId(department)}>
                {department.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">
            Doctor
          </label>

          <select
            value={filters.doctorId}
            onChange={(e) => {
              setFilters((current) => ({
                ...current,
                doctorId: e.target.value,
              }));
              setPage(0);
            }}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
          >
            <option value="all">All Doctors</option>

            {selectedDepartmentDoctors.map((doctor) => (
              <option key={getId(doctor)} value={getId(doctor)}>
                {doctor.name || doctor.fullName}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">
            Status
          </label>

          <select
            value={filters.status}
            onChange={(e) => {
              setFilters((current) => ({
                ...current,
                status: e.target.value,
              }));
              setPage(0);
            }}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
          >
            <option value="all">All Statuses</option>
            <option value="waiting">Waiting</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
            <option value="missed">Missed Turn</option>
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">
            Date
          </label>

          <input
            type="date"
            value={filters.date}
            onChange={(e) => {
              setFilters((current) => ({
                ...current,
                date: e.target.value,
              }));
              setPage(0);
            }}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
          />
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-center justify-between rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <span>{error}</span>

          <button
            onClick={() => setError("")}
            aria-label="Dismiss error"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Queue Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Loading queue...
          </div>
        ) : current.length === 0 ? (
          <div className="p-10 text-center">
            <Ticket className="mx-auto mb-3 h-10 w-10 text-slate-300" />

            <h3 className="font-semibold text-slate-800">
              No tokens found
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              Adjust your search or filters.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1100px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Token</th>
                  <th className="px-4 py-3">Patient</th>
                  <th className="px-4 py-3">Doctor</th>
                  <th className="px-4 py-3">Department</th>
                  <th className="px-4 py-3">Position</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Arrival</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {current.map((token) => (
                  <tr key={getId(token)} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-semibold text-blue-700">
                      {token.tokenId || "—"}
                    </td>

                    <td className="px-4 py-3 font-medium text-slate-800">
                      {getPatientName(token)}
                    </td>

                    <td className="px-4 py-3 text-slate-600">
                      {getDoctorName(token)}
                    </td>

                    <td className="px-4 py-3 text-slate-600">
                      {getDepartmentName(token)}
                    </td>

                    <td className="px-4 py-3 text-slate-600">
                      {token.queuePosition ?? "—"}
                    </td>

                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                          statusStyles[token.status] ||
                          "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {formatStatus(token.status)}
                      </span>
                    </td>

                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-medium ${getArrivalStyle(
                          token.arrivalStatus
                        )}`}
                      >
                        {getArrivalLabel(token.arrivalStatus)}
                      </span>
                    </td>

                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setSelectedToken(token)}
                          title="View token"
                          className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100"
                        >
                          <Eye className="h-4 w-4" />
                        </button>

                        {token.status === "waiting" &&
                          !token.arrivalAt &&
                          !token.isWalkIn && (
                            <button
                              onClick={() => setArrivalToken(token)}
                              className="rounded-lg border border-blue-200 px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50"
                            >
                              Check In
                            </button>
                          )}

                        {token.status === "missed" && (
                          <button
                            onClick={() => setArrivalToken(token)}
                            className="rounded-lg border border-green-200 px-3 py-1.5 text-xs font-medium text-green-700 hover:bg-green-50"
                          >
                            Rejoin Queue
                          </button>
                        )}

                        {token.status === "waiting" && (
                          <button
                            onClick={() => setCancelToken(token)}
                            className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pagination */}
      {!loading && filtered.length > 0 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-slate-500">
            Showing {page * PAGE_SIZE + 1}–
            {Math.min((page + 1) * PAGE_SIZE, filtered.length)} of{" "}
            {filtered.length}
          </p>

          <div className="flex items-center gap-3">
            <button
              disabled={page === 0}
              onClick={() => setPage((value) => value - 1)}
              className="rounded-lg border border-slate-300 p-2 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <span className="text-sm font-medium text-slate-700">
              Page {page + 1} of {pages}
            </span>

            <button
              disabled={page + 1 >= pages}
              onClick={() => setPage((value) => value + 1)}
              className="rounded-lg border border-slate-300 p-2 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Token Details Dialog */}
      {selectedToken && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">
                Token Details
              </h2>

              <button
                onClick={() => setSelectedToken(null)}
                className="rounded-lg p-2 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3 text-sm text-slate-700">
              <p><strong>Token:</strong> {selectedToken.tokenId || "—"}</p>
              <p><strong>Patient:</strong> {getPatientName(selectedToken)}</p>
              <p><strong>Doctor:</strong> {getDoctorName(selectedToken)}</p>
              <p><strong>Department:</strong> {getDepartmentName(selectedToken)}</p>
              <p><strong>Queue Position:</strong> {selectedToken.queuePosition ?? "—"}</p>
              <p><strong>Estimated Wait:</strong> {selectedToken.estimatedWaitingTime ?? "—"} minutes</p>
              <p><strong>Status:</strong> {formatStatus(selectedToken.status)}</p>
              <p><strong>Arrival:</strong> {getArrivalLabel(selectedToken.arrivalStatus)}</p>
              <p><strong>Arrival Time:</strong> {selectedToken.arrivalAt ? new Date(selectedToken.arrivalAt).toLocaleString("en-IN") : "—"}</p>
              <p><strong>Symptoms:</strong> {selectedToken.symptoms || "—"}</p>
            </div>

            <button
              onClick={() => setSelectedToken(null)}
              className="mt-6 w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Arrival / Rejoin Dialog */}
      {arrivalToken && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-bold text-slate-900">
              {arrivalToken.status === "missed"
                ? "Rejoin Queue"
                : "Patient Check In"}
            </h2>

            <p className="mt-2 text-sm text-slate-600">
              {arrivalToken.status === "missed"
                ? "Add this patient to the end of the queue for token"
                : "Confirm that the patient has arrived for token"}{" "}
              <strong>{arrivalToken.tokenId}</strong>.
            </p>

            <div className="mt-6 flex flex-col gap-3">
              <button
                disabled={actionLoading}
                onClick={confirmArrival}
                className={`rounded-lg px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50 ${
                  arrivalToken.status === "missed"
                    ? "bg-green-600 hover:bg-green-700"
                    : "bg-blue-600 hover:bg-blue-700"
                }`}
              >
                {actionLoading
                  ? "Processing..."
                  : arrivalToken.status === "missed"
                    ? "Confirm Rejoin"
                    : "Confirm Patient Arrival"}
              </button>

              <button
                disabled={actionLoading}
                onClick={() => setArrivalToken(null)}
                className="rounded-lg px-4 py-2 text-sm text-slate-500 hover:bg-slate-100 disabled:opacity-50"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cancel Confirmation */}
      {cancelToken && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-bold text-slate-900">
              Cancel Token?
            </h2>

            <p className="mt-2 text-sm text-slate-600">
              Are you sure you want to cancel token{" "}
              <strong>{cancelToken.tokenId}</strong>?
            </p>

            <div className="mt-6 flex justify-end gap-3">
              <button
                disabled={actionLoading}
                onClick={() => setCancelToken(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 disabled:opacity-50"
              >
                Keep Token
              </button>

              <button
                disabled={actionLoading}
                onClick={confirmCancel}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
              >
                {actionLoading ? "Cancelling..." : "Cancel Token"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
