
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ClipboardList, UserRound, AlertCircle } from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import { listPatients } from "../../services/patientService";
import BookingForm from "../../components/queue/BookingForm";

export default function BookToken() {
  const { user } = useAuth();

  const [patient, setPatient] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchPatient = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await listPatients();
        const patients = Array.isArray(response) ? response : [];

        setPatient(patients[0] || null);
      } catch (err) {
        console.error("Unable to load patient profile:", err);

        setError(
          err.response?.data?.message ||
            "Unable to load your patient profile. Please try again."
        );
      } finally {
        setLoading(false);
      }
    };

    if (user) {
      fetchPatient();
    } else {
      setLoading(false);
    }
  }, [user]);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Page heading */}
      <div>
        <div className="flex items-center gap-2">
          <div className="rounded-lg bg-blue-100 p-2">
            <ClipboardList className="h-6 w-6 text-blue-600" />
          </div>

          <h1 className="text-2xl font-bold text-gray-900">
            Book Token
          </h1>
        </div>

        <p className="mt-2 text-sm text-gray-500">
          Choose a department, doctor and available appointment slot
          to generate your digital token.
        </p>
      </div>

      {/* Loading */}
      {loading && (
        <div className="rounded-xl border border-gray-200 bg-white p-8 text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-blue-200 border-t-blue-600" />

          <p className="mt-3 text-sm text-gray-500">
            Loading your patient profile...
          </p>
        </div>
      )}

      {/* Error */}
      {!loading && error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-5">
          <div className="flex items-center gap-2 text-red-700">
            <AlertCircle className="h-5 w-5" />
            <p className="font-medium">{error}</p>
          </div>
        </div>
      )}

      {/* Patient profile missing */}
      {!loading && !error && (!patient || !patient.age || !patient.phone) && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-6">
          <div className="flex items-center gap-3">
            <UserRound className="h-6 w-6 text-amber-600" />

            <h2 className="font-semibold text-gray-900">
              Patient Details Required
            </h2>
          </div>

          <p className="mt-3 text-sm text-gray-600">
            Please complete your patient profile before booking
            an appointment.
          </p>

          <Link
            to="/patient/form"
            className="mt-5 inline-flex rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
          >
            Complete Patient Form
          </Link>
        </div>
      )}

      {/* Booking form */}
      {!loading && !error && patient && patient.age && patient.phone && (
        <BookingForm patient={patient} />
      )}
    </div>
  );
}
