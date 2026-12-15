
import { useEffect, useState } from "react";
import { CheckCircle2, ClipboardList } from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import {
  listPatients,
  createPatient,
  updatePatient,
} from "../../services/patientService";

import PatientDetailsForm from "../../components/patient/PatientDetailsForm";

export default function PatientForm() {
  const { user } = useAuth();

  const [patient, setPatient] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  // Load the logged-in patient's profile
  useEffect(() => {
    const fetchPatient = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await listPatients();

        const patients = Array.isArray(response)
          ? response
          : response?.patients || [];

        setPatient(patients[0] || null);
      } catch (err) {
        console.error("Failed to load patient profile:", err);

        setError(
          err.response?.data?.message ||
            "Unable to load patient details. Please try again."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchPatient();
  }, []);

  // Create or update patient profile
  const handleSave = async (values) => {
    try {
      setBusy(true);
      setSaved(false);
      setError("");

      let response;

      if (patient?._id) {
        response = await updatePatient(patient._id, values);
      } else {
        response = await createPatient({
          ...values,
          userId: user?._id,
          email: user?.email,
        });
      }

      setPatient(response?.patient || response);
      setSaved(true);
    } catch (err) {
      console.error("Failed to save patient details:", err);

      setError(
        err.response?.data?.message ||
          "Unable to save patient details. Please try again."
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl">
      {/* Page Heading */}
      <div className="mb-6">
        <div className="mb-2 flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
            <ClipboardList className="h-5 w-5" />
          </span>

          <h1 className="text-2xl font-bold text-slate-900">
            Patient Form
          </h1>
        </div>

        <p className="text-sm text-slate-500">
          Your personal and medical details are used on every token you book.
        </p>
      </div>

      {/* Success Message */}
      {saved && (
        <div className="mb-5 flex items-center gap-2 rounded-xl bg-green-50 px-4 py-3 text-sm font-medium text-green-700">
          <CheckCircle2 className="h-5 w-5" />
          Patient details saved successfully.
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Form Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        {loading ? (
          <div className="space-y-5 animate-pulse">
            <div className="h-10 rounded-lg bg-slate-100" />
            <div className="h-10 rounded-lg bg-slate-100" />
            <div className="h-10 rounded-lg bg-slate-100" />
            <div className="h-24 rounded-lg bg-slate-100" />
            <div className="h-10 w-32 rounded-lg bg-slate-100" />
          </div>
        ) : (
          <PatientDetailsForm
            initial={patient}
            busy={busy}
            submitLabel={patient ? "Update details" : "Save details"}
            onSubmit={handleSave}
          />
        )}
      </div>
    </div>
  );
}
