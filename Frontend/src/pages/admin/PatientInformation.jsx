
import { useEffect, useMemo, useState } from "react";
import {
  Search,
  Phone,
  Droplet,
  MapPin,
  CalendarDays,
  Pencil,
  X,
  UserRound,
} from "lucide-react";

import {
  listPatients,
  updatePatient,
  deletePatient,
} from "../../services/patientService";

import { listTokens } from "../../services/tokenService";

const formatDate = (date) => {
  if (!date) return "—";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getStatusStyle = (status) => {
  const styles = {
    waiting: "bg-yellow-100 text-yellow-700",
    in_progress: "bg-blue-100 text-blue-700",
    completed: "bg-green-100 text-green-700",
    cancelled: "bg-red-100 text-red-700",
    missed: "bg-gray-100 text-gray-700",
  };

  return styles[status] || "bg-gray-100 text-gray-700";
};

export default function PatientInformation() {
  const [patients, setPatients] = useState([]);
  const [tokens, setTokens] = useState([]);

  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState("");

  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Load patients and token history
  const loadData = async () => {
    try {
      setLoading(true);
      setError("");

      const [patientData, tokenData] = await Promise.all([
        listPatients(),
        listTokens(),
      ]);

      setPatients(
        Array.isArray(patientData) ? patientData : []
      );

      setTokens(
        Array.isArray(tokenData) ? tokenData : []
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to load patient information."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Search patients
  const results = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return patients;

    return patients.filter((patient) =>
      `${patient.fullName} ${patient.email || ""} ${patient.phone || ""}`
        .toLowerCase()
        .includes(query)
    );
  }, [patients, search]);

  // Selected patient
  const selected =
    patients.find((patient) => patient._id === selectedId) ||
    results[0] ||
    null;

  // Selected patient's token history
  const history = useMemo(() => {
    if (!selected) return [];

    return tokens
      .filter((token) => {
        const patientId =
          token.patientId?._id || token.patientId;

        return String(patientId) === String(selected._id);
      })
      .sort(
        (a, b) =>
          new Date(b.appointmentDate) -
          new Date(a.appointmentDate)
      );
  }, [tokens, selected]);

  // Update form
  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // Save patient information
  const handleSave = async (e) => {
    e.preventDefault();

    if (!form.fullName.trim()) {
      setError("Patient name is required.");
      return;
    }

    try {
      setBusy(true);
      setError("");
      setNotice("");

      const payload = {
        fullName: form.fullName.trim(),
        email: form.email?.trim() || "",
        phone: form.phone?.trim() || "",
        age: form.age === "" ? undefined : Number(form.age),
        bloodGroup: form.bloodGroup || null,
        address: form.address?.trim() || "",
      };

      await updatePatient(selected._id, payload);

      setEditing(false);
      setForm(null);
      setNotice("Patient information updated successfully.");

      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to update patient information."
      );
    } finally {
      setBusy(false);
    }
  };

  // Delete patient
  const handleDelete = async () => {
    if (!selected || busy) return;

    const confirmed = window.confirm(
      `Are you sure you want to delete ${selected.fullName}?`
    );

    if (!confirmed) return;

    try {
      setBusy(true);
      setError("");
      setNotice("");

      await deletePatient(selected._id);

      setSelectedId("");
      setEditing(false);
      setForm(null);

      setNotice("Patient deleted successfully.");

      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to delete patient."
      );
    } finally {
      setBusy(false);
    }
  };

  // Open edit form
  const openEdit = () => {
    setError("");
    setNotice("");

    setForm({
      fullName: selected.fullName || "",
      email: selected.email || "",
      phone: selected.phone || "",
      age: selected.age ?? "",
      bloodGroup: selected.bloodGroup || "",
      address: selected.address || "",
    });

    setEditing(true);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Patient Information
        </h1>

        <p className="mt-1 text-sm text-gray-500">
          Patient records, contact details and appointment history.
        </p>
      </div>

      {/* Notice */}
      {notice && (
        <div className="rounded-lg bg-green-50 px-4 py-3 text-sm text-green-700">
          {notice}
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="flex items-center justify-between gap-3 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}

          <button onClick={() => setError("")}>
            <X size={17} />
          </button>
        </div>
      )}

      {loading ? (
        <div className="h-64 animate-pulse rounded-xl border bg-gray-100" />
      ) : patients.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 bg-white py-16 text-center">
          <UserRound
            size={40}
            className="mx-auto text-gray-400"
          />

          <h3 className="mt-3 font-semibold text-gray-800">
            No patients registered
          </h3>

          <p className="mt-1 text-sm text-gray-500">
            Register a patient to start building records.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-5">
          {/* Patient List */}
          <div className="lg:col-span-2">
            <div className="relative">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />

              <input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setSelectedId("");
                  setEditing(false);
                }}
                placeholder="Search patients by name, email or phone"
                className="w-full rounded-lg border border-gray-300 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div className="mt-3 max-h-[520px] space-y-2 overflow-y-auto pr-1">
              {results.length === 0 && (
                <p className="py-6 text-center text-sm text-gray-500">
                  No matching patients found.
                </p>
              )}

              {results.map((patient) => {
                const visitCount = tokens.filter((token) => {
                  const patientId =
                    token.patientId?._id || token.patientId;

                  return String(patientId) === String(patient._id);
                }).length;

                return (
                  <button
                    key={patient._id}
                    onClick={() => {
                      setSelectedId(patient._id);
                      setEditing(false);
                      setForm(null);
                      setError("");
                    }}
                    className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-3 text-left transition ${
                      selected?._id === patient._id
                        ? "border-blue-500 bg-blue-50"
                        : "border-gray-200 bg-white hover:border-blue-300"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-gray-900">
                        {patient.fullName}
                      </p>

                      <p className="truncate text-xs text-gray-500">
                        {patient.phone || "No phone"}
                      </p>
                    </div>

                    <span className="shrink-0 rounded-full bg-gray-100 px-2.5 py-1 text-xs font-semibold text-gray-600">
                      {visitCount} visits
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Patient Details */}
          <div className="lg:col-span-3">
            {selected && !editing && (
              <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-gray-900">
                      {selected.fullName}
                    </h2>

                    <p className="text-sm text-gray-500">
                      {selected.email || "No email on record"}
                    </p>
                  </div>

                  {/* Edit and Delete Buttons */}
                  <div className="flex items-center gap-2">
                    <button
                      onClick={openEdit}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                    >
                      <Pencil size={15} />
                      Edit
                    </button>

                    <button
                      onClick={handleDelete}
                      disabled={busy}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                    >
                      Delete
                    </button>
                  </div>
                </div>

                {/* Patient Information */}
                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  <Info
                    icon={Phone}
                    label="Phone"
                    value={selected.phone}
                  />

                  <Info
                    icon={Droplet}
                    label="Blood group"
                    value={selected.bloodGroup}
                  />

                  <Info
                    icon={CalendarDays}
                    label="Age"
                    value={
                      selected.age !== undefined &&
                      selected.age !== null
                        ? `${selected.age} years`
                        : ""
                    }
                  />

                  <Info
                    icon={MapPin}
                    label="Address"
                    value={selected.address}
                  />
                </div>

                {/* Appointment History */}
                <h3 className="mt-7 text-sm font-bold text-gray-900">
                  Appointment History
                </h3>

                {history.length === 0 ? (
                  <p className="mt-3 rounded-xl border border-dashed border-gray-300 px-4 py-7 text-center text-sm text-gray-500">
                    No appointments yet.
                  </p>
                ) : (
                  <div className="mt-3 divide-y divide-gray-100 rounded-xl border border-gray-200">
                    {history.map((token) => (
                      <div
                        key={token._id}
                        className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                      >
                        <div>
                          <p className="text-sm font-semibold text-gray-900">
                            <span className="text-blue-600">
                              {token.tokenId}
                            </span>

                            {" · "}

                            {token.doctorId?.name || "Doctor"}
                          </p>

                          <p className="mt-1 text-xs text-gray-500">
                            {formatDate(token.appointmentDate)}
                            {" · "}
                            {token.departmentId?.name || "Department"}
                          </p>
                        </div>

                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${getStatusStyle(
                            token.status
                          )}`}
                        >
                          {token.status?.replace("_", " ")}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Edit Patient */}
            {selected && editing && (
              <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
                <div className="mb-5 flex items-center justify-between">
                  <h2 className="text-sm font-bold text-gray-900">
                    Edit {selected.fullName}
                  </h2>

                  <button
                    onClick={() => {
                      setEditing(false);
                      setForm(null);
                    }}
                    className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100"
                  >
                    <X size={18} />
                  </button>
                </div>

                <form onSubmit={handleSave} className="space-y-4">
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-gray-700">
                      Full Name
                    </label>

                    <input
                      name="fullName"
                      value={form.fullName}
                      onChange={handleChange}
                      required
                      className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                    />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-gray-700">
                        Email
                      </label>

                      <input
                        type="email"
                        name="email"
                        value={form.email}
                        onChange={handleChange}
                        className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                      />
                    </div>

                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-gray-700">
                        Phone
                      </label>

                      <input
                        name="phone"
                        value={form.phone}
                        onChange={handleChange}
                        className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                      />
                    </div>

                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-gray-700">
                        Age
                      </label>

                      <input
                        type="number"
                        name="age"
                        min="0"
                        max="120"
                        value={form.age}
                        onChange={handleChange}
                        className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                      />
                    </div>

                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-gray-700">
                        Blood Group
                      </label>

                      <select
                        name="bloodGroup"
                        value={form.bloodGroup}
                        onChange={handleChange}
                        className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                      >
                        <option value="">Not specified</option>

                        {[
                          "A+",
                          "A-",
                          "B+",
                          "B-",
                          "O+",
                          "O-",
                          "AB+",
                          "AB-",
                        ].map((group) => (
                          <option key={group} value={group}>
                            {group}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-gray-700">
                      Address
                    </label>

                    <textarea
                      name="address"
                      rows={3}
                      value={form.address}
                      onChange={handleChange}
                      className="w-full resize-none rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                    />
                  </div>

                  <div className="flex justify-end gap-3 border-t border-gray-100 pt-4">
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(false);
                        setForm(null);
                      }}
                      className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                    >
                      Cancel
                    </button>

                    <button
                      type="submit"
                      disabled={busy}
                      className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                    >
                      {busy ? "Saving..." : "Save Changes"}
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// Reusable information item
function Info({ icon: Icon, label, value }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-3">
      <p className="flex items-center gap-1.5 text-xs text-gray-500">
        <Icon size={13} />
        {label}
      </p>

      <p className="mt-1 break-words text-sm font-medium text-gray-800">
        {value || "—"}
      </p>
    </div>
  );
}
