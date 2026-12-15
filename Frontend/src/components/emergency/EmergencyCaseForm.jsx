
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Search,
  Siren,
} from "lucide-react";

import { registerCase } from "../../services/emergencyService";
import { listPatients } from "../../services/patientService";
import { listDepartments } from "../../services/departmentService";
import { listDoctors } from "../../services/doctorService";
import { BLOOD_GROUP_OPTIONS } from "../../utils/emergency";

export default function EmergencyCaseForm({ onCreated }) {
  const [patients, setPatients] = useState([]);
  const [search, setSearch] = useState("");
  const [mode, setMode] = useState("existing");
  const [patientId, setPatientId] = useState("");

  const [newPatient, setNewPatient] = useState({
    fullName: "",
    age: "",
    phone: "",
    bloodGroup: "",
  });

  const [departments, setDepartments] = useState([]);
  const [doctors, setDoctors] = useState([]);

  const [form, setForm] = useState({
    departmentId: "",
    doctorId: "",
    emergencyReason: "",
  });

  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState(null);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);

      try {
        const [patientData, departmentData] = await Promise.all([
          listPatients(),
          listDepartments(),
        ]);

        setPatients(
          Array.isArray(patientData)
            ? patientData
            : patientData?.patients || patientData?.data || []
        );

        setDepartments(
          Array.isArray(departmentData)
            ? departmentData
            : departmentData?.departments || departmentData?.data || []
        );
      } catch (err) {
        setError(
          err.response?.data?.message ||
          err.response?.data?.error ||
          "Could not load patients and departments."
        );
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  useEffect(() => {
    if (!form.departmentId) {
      setDoctors([]);
      return;
    }

    const loadDoctors = async () => {
      try {
        const data = await listDoctors({ departmentId: form.departmentId });

        setDoctors(
          Array.isArray(data)
            ? data
            : data?.doctors || data?.data || []
        );
      } catch (err) {
        setDoctors([]);
        setError(
          err.response?.data?.message ||
          err.response?.data?.error ||
          "Could not load doctors."
        );
      }
    };

    loadDoctors();

    setForm((current) => ({
      ...current,
      doctorId: "",
    }));
  }, [form.departmentId]);

  const results = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return patients.slice(0, 6);

    return patients
      .filter((patient) =>
        `${patient.fullName || ""} ${patient.phone || ""} ${patient.email || ""}`
          .toLowerCase()
          .includes(query)
      )
      .slice(0, 6);
  }, [patients, search]);

  const submit = async () => {
    setError("");

    if (!form.departmentId) {
      setError("Select the department the patient was brought to.");
      return;
    }

    if (form.emergencyReason.trim().length < 5) {
      setError("Describe the reported condition.");
      return;
    }

    if (mode === "existing" && !patientId) {
      setError("Select the patient.");
      return;
    }

    if (mode === "new" && newPatient.fullName.trim().length < 2) {
      setError("Enter the patient name.");
      return;
    }

    setBusy(true);

    try {
      const payload = {
        patientId: mode === "existing" ? patientId : "",
        patientName: mode === "new" ? newPatient.fullName.trim() : "",
        age: mode === "new" ? Number(newPatient.age) || 0 : 0,
        phone: mode === "new" ? newPatient.phone.trim() : "",
        bloodGroup: mode === "new" ? newPatient.bloodGroup : "",
        departmentId: form.departmentId,
        doctorId: form.doctorId || "",
        emergencyReason: form.emergencyReason.trim(),
      };

      const response = await registerCase(payload);

      const emergencyCase =
        response?.case || response?.data?.case || response?.data || response;

      setCreated(emergencyCase);

      setSearch("");
      setPatientId("");

      setNewPatient({
        fullName: "",
        age: "",
        phone: "",
        bloodGroup: "",
      });

      setForm({
        departmentId: "",
        doctorId: "",
        emergencyReason: "",
      });

      if (onCreated) onCreated();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.response?.data?.error ||
        err.message ||
        "Could not register the emergency case."
      );
    } finally {
      setBusy(false);
    }
  };

  if (created) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-5">
        <div className="flex items-center gap-2.5">
          <CheckCircle2 className="h-5 w-5 text-red-600" />

          <p className="text-base font-extrabold">
            Emergency case {created.caseNumber}
          </p>
        </div>

        <p className="mt-1 text-sm text-gray-600">
          {created.patientName} · {created.departmentName}
        </p>

        <div className="mt-3 rounded-xl bg-white px-3 py-2.5 text-sm">
          <p className="font-semibold text-amber-700">
            Awaiting Assessment
          </p>

          <p className="mt-0.5 text-gray-500">
            No normal appointment or token is needed. Clinical staff
            will assess the case and assign its priority.
          </p>
        </div>

        <button
          type="button"
          className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white"
          onClick={() => setCreated(null)}
        >
          Register another emergency
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="flex items-center gap-2">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-50 text-red-600">
          <Siren className="h-4 w-4" />
        </span>

        <div>
          <p className="text-sm font-bold">
            Register an emergency case
          </p>

          <p className="text-xs text-gray-500">
            Reception desk only — priority is set by clinical staff.
          </p>
        </div>
      </div>

      {error && (
        <div className="mt-4 rounded-xl bg-red-50 px-3 py-2 text-sm font-medium text-red-700">
          {error}
        </div>
      )}

      {loading && (
        <p className="mt-4 flex items-center gap-2 text-sm text-gray-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading patients and departments...
        </p>
      )}

      <div className="mt-4 flex rounded-xl bg-gray-100 p-1">
        {[
          { key: "existing", label: "Registered patient" },
          { key: "new", label: "New / unregistered" },
        ].map((option) => (
          <button
            key={option.key}
            type="button"
            onClick={() => setMode(option.key)}
            className={`flex-1 rounded-lg px-2 py-2 text-xs font-semibold ${
              mode === option.key
                ? "bg-white text-gray-900 shadow-sm"
                : "text-gray-500"
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>

      {mode === "existing" ? (
        <div className="mt-4">
          <label className="text-sm font-medium">
            Find the patient
          </label>

          <div className="relative mt-1.5">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Name, phone or email"
              className="w-full rounded-lg border py-2.5 pl-10 pr-3 text-sm"
            />
          </div>

          <div className="mt-2 space-y-1.5">
            {results.length === 0 && (
              <p className="rounded-xl border border-dashed px-3 py-3 text-center text-xs text-gray-500">
                No patient found — switch to New / unregistered.
              </p>
            )}

            {results.map((patient) => {
              const id = patient._id || patient.id;

              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setPatientId(id)}
                  className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left ${
                    patientId === id
                      ? "border-red-400 bg-red-50"
                      : "border-gray-200 hover:border-red-300"
                  }`}
                >
                  <span>
                    <span className="block text-sm font-semibold">
                      {patient.fullName}
                    </span>

                    <span className="block text-xs text-gray-500">
                      {patient.phone || "No phone"} ·{" "}
                      {patient.bloodGroup || "—"} · Age{" "}
                      {patient.age ?? "—"}
                    </span>
                  </span>

                  {patientId === id && (
                    <span className="text-xs font-bold text-red-600">
                      Selected
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="text-sm font-medium">
              Patient name
            </label>

            <input
              value={newPatient.fullName}
              onChange={(e) =>
                setNewPatient((p) => ({
                  ...p,
                  fullName: e.target.value,
                }))
              }
              placeholder="Name as reported"
              className="mt-1.5 w-full rounded-lg border p-2.5 text-sm"
            />
          </div>

          <div>
            <label className="text-sm font-medium">Age</label>

            <input
              type="number"
              min="0"
              max="120"
              value={newPatient.age}
              onChange={(e) =>
                setNewPatient((p) => ({
                  ...p,
                  age: e.target.value,
                }))
              }
              className="mt-1.5 w-full rounded-lg border p-2.5 text-sm"
            />
          </div>

          <div>
            <label className="text-sm font-medium">Phone</label>

            <input
              value={newPatient.phone}
              onChange={(e) =>
                setNewPatient((p) => ({
                  ...p,
                  phone: e.target.value,
                }))
              }
              placeholder="Contact number"
              className="mt-1.5 w-full rounded-lg border p-2.5 text-sm"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="text-sm font-medium">
              Blood group
            </label>

            <select
              value={newPatient.bloodGroup}
              onChange={(e) =>
                setNewPatient((p) => ({
                  ...p,
                  bloodGroup: e.target.value,
                }))
              }
              className="mt-1.5 w-full rounded-lg border p-2.5 text-sm"
            >
              <option value="">If known</option>

              {BLOOD_GROUP_OPTIONS.map((bloodGroup) => (
                <option key={bloodGroup} value={bloodGroup}>
                  {bloodGroup}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div>
          <label className="text-sm font-medium">
            Department
          </label>

          <select
            value={form.departmentId}
            onChange={(e) =>
              setForm((f) => ({
                ...f,
                departmentId: e.target.value,
                doctorId: "",
              }))
            }
            className="mt-1.5 w-full rounded-lg border p-2.5 text-sm"
          >
            <option value="">Select department</option>

            {departments.map((department) => (
              <option
                key={department._id || department.id}
                value={department._id || department.id}
              >
                {department.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-sm font-medium">
            Clinician (optional)
          </label>

          <select
            value={form.doctorId}
            onChange={(e) =>
              setForm((f) => ({
                ...f,
                doctorId: e.target.value,
              }))
            }
            disabled={!form.departmentId}
            className="mt-1.5 w-full rounded-lg border p-2.5 text-sm disabled:bg-gray-100"
          >
            <option value="">
              Assign at assessment
            </option>

            {doctors.map((doctor) => (
              <option
                key={doctor._id || doctor.id}
                value={doctor._id || doctor.id}
              >
                {doctor.name || doctor.fullName}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-3">
        <label className="text-sm font-medium">
          Reported condition
        </label>

        <textarea
          rows={3}
          value={form.emergencyReason}
          onChange={(e) =>
            setForm((f) => ({
              ...f,
              emergencyReason: e.target.value,
            }))
          }
          placeholder="What the patient or attendant reported"
          className="mt-1.5 w-full rounded-lg border p-2.5 text-sm"
        />
      </div>

      <div className="mt-3 flex items-start gap-2 rounded-xl bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">
        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        Reception cannot decide urgency. A clinician will assess
        the case and set the priority.
      </div>

      <p className="mt-2 text-xs text-gray-500">
        Routine consultation without a booking?{" "}
        <Link
          to="/admin/walk-in"
          className="font-semibold text-blue-600 hover:underline"
        >
          Generate a regular walk-in token
        </Link>{" "}
        instead.
      </p>

      <button
        type="button"
        onClick={submit}
        disabled={busy || loading}
        className="mt-4 flex h-11 w-full items-center justify-center rounded-lg bg-red-600 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
      >
        {busy ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Registering...
          </>
        ) : (
          <>
            <Siren className="mr-2 h-4 w-4" />
            Register emergency case
          </>
        )}
      </button>
    </div>
  );
}
