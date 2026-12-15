
import { useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  Siren,
  Ticket,
  UserPlus,
} from "lucide-react";

import PageHeader from "../../components/common/PageHeader";
import BookingForm from "../../components/queue/BookingForm";
import PatientDetailsForm from "../../components/patient/PatientDetailsForm";
import { createPatient } from "../../services/patientService";

export default function WalkInToken() {
  const [patient, setPatient] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const register = async (values) => {
    setBusy(true);
    setError("");

    try {
      const response = await createPatient({
        ...values,
        email: values.email || "",
      });

      const record = response.patient || response.data || response;

      setPatient(record);
    } catch (e) {
      setError(
        e.response?.data?.message ||
          e.message ||
          "Could not register the patient."
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-3xl">
      <PageHeader
        title="Regular Walk-in Token"
        description="Register a patient who arrives at the hospital without an online booking. This generates a routine consultation token with normal priority."
      />

      <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[12.5px] text-red-700">
        <Siren className="mt-0.5 h-4 w-4 shrink-0" />

        <span>
          Potential emergency? Do not use this page.{" "}
          <Link
            to="/admin/emergency"
            className="font-semibold underline"
          >
            Register an emergency case
          </Link>{" "}
          and clinical staff will assess it and set the priority.
        </span>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-3 flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
            <UserPlus className="h-4 w-4" />
          </span>

          <p className="text-sm font-bold">
            1. Register the patient
          </p>
        </div>

        {error && (
          <div className="mb-3 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
            {error}
          </div>
        )}

        <p className="mb-4 rounded-xl bg-blue-50 px-3.5 py-2.5 text-[12.5px] font-medium text-blue-800">
          Blood group and address are optional. No email or portal account is
          needed to register a patient at the reception desk.
        </p>

        {!patient ? (
          <PatientDetailsForm
            busy={busy}
            submitLabel="Save patient"
            requireBloodGroup={false}
            requireAddress={false}
            onSubmit={register}
          />
        ) : (
          <div className="rounded-xl border border-slate-200 p-4">
            <p className="text-sm font-semibold text-green-600">
              Patient registered successfully.
            </p>

            <p className="mt-1 text-sm">
              {patient.fullName}
            </p>

            <button
              type="button"
              onClick={() => setPatient(null)}
              className="mt-3 text-sm font-medium text-blue-600 underline"
            >
              Register another patient
            </button>
          </div>
        )}
      </div>

      <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <p className="mb-3 text-sm font-bold">
          2. Department, doctor and token
        </p>

        {patient ? (
          <>
            <div className="mb-4 flex items-center gap-2 rounded-xl bg-blue-50 px-3.5 py-2.5 text-[12.5px] font-medium text-blue-800">
              <Ticket className="h-4 w-4" />
              Generating a regular token for {patient.fullName}
            </div>

            <BookingForm
              patient={patient}
              isAdmin
              walkIn
            />
          </>
        ) : (
          <p className="rounded-xl border border-dashed border-slate-200 px-4 py-8 text-center text-[13px] text-slate-500">
            Register the patient above to continue.
          </p>
        )}
      </div>

      <p className="mt-4 flex items-start gap-2 text-[11.5px] text-slate-500">
        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        Walk-in tokens are always normal priority and join the doctor&apos;s
        routine queue. They are never added to the emergency queue.
      </p>
    </div>
  );
}
