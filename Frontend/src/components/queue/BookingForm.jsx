
import { useEffect, useState } from "react";
import { CheckCircle2, Loader2, Ticket } from "lucide-react";

import { listDepartments } from "../../services/departmentService";
import { listDoctors } from "../../services/doctorService";
import { bookToken } from "../../services/tokenService";

// Get today's date using hospital timezone (IST).
const getToday = () => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const values = Object.fromEntries(
    parts.map(({ type, value }) => [type, value])
  );

  return `${values.year}-${values.month}-${values.day}`;
};

// Allow booking for today and the next 6 calendar days.
const getMaxBookingDate = () => {
  const [year, month, day] = getToday().split("-").map(Number);

  const maxDate = new Date(Date.UTC(year, month - 1, day + 6));

  return maxDate.toISOString().slice(0, 10);
};
// Disable Sundays in the appointment date picker.
const isSunday = (dateString) => {
  const [year, month, day] = dateString.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));

  return date.getUTCDay() === 0;
};

const formatDate = (date) =>
  new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

export default function BookingForm({
  patient,
  isAdmin = false,
  walkIn = false,
  onBooked,
}) {
  const [departments, setDepartments] = useState([]);
  const [doctors, setDoctors] = useState([]);

  const [form, setForm] = useState({
    departmentId: "",
    doctorId: "",
    appointmentDate: getToday(),
    symptoms: "",
  });

  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [loadingDepartments, setLoadingDepartments] = useState(true);
  const [loadingDoctors, setLoadingDoctors] = useState(false);
  const [booked, setBooked] = useState(null);

  // Load active departments.
  useEffect(() => {
    const fetchDepartments = async () => {
      try {
        setLoadingDepartments(true);

        const response = await listDepartments(true);
        setDepartments(Array.isArray(response) ? response : []);
      } catch (error) {
        setErrors({
          form:
            error.response?.data?.message ||
            "Unable to load departments.",
        });
      } finally {
        setLoadingDepartments(false);
      }
    };

    fetchDepartments();
  }, []);

  // Load available doctors when department changes.
  useEffect(() => {
    if (!form.departmentId) {
      setDoctors([]);
      return;
    }

    let cancelled = false;

    const fetchDoctors = async () => {
      try {
        setLoadingDoctors(true);
        setDoctors([]);

        const response = await listDoctors({
          departmentId: form.departmentId,
          available: true,
        });

        if (!cancelled) {
          setDoctors(Array.isArray(response) ? response : []);
        }
      } catch (error) {
        if (!cancelled) {
          setErrors({
            form:
              error.response?.data?.message ||
              "Unable to load doctors.",
          });
        }
      } finally {
        if (!cancelled) setLoadingDoctors(false);
      }
    };

    fetchDoctors();

    return () => {
      cancelled = true;
    };
  }, [form.departmentId]);

  const updateField = (field, value) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));

    setErrors((previous) => ({
      ...previous,
      [field]: "",
      form: "",
    }));
  };

  const handleDepartmentChange = (value) => {
    setForm((previous) => ({
      ...previous,
      departmentId: value,
      doctorId: "",
    }));

    setErrors({});
  };

  const handleDoctorChange = (value) => {
    setForm((previous) => ({
      ...previous,
      doctorId: value,
    }));

    setErrors({});
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const validationErrors = {};

    if (!patient?._id) {
      validationErrors.patient =
        "Complete your patient form before booking a token.";
    }

    if (!form.departmentId) {
      validationErrors.departmentId = "Select a department.";
    }

    if (!form.doctorId) {
      validationErrors.doctorId = "Select a doctor.";
    }
    if (isSunday(form.appointmentDate)) {
      validationErrors.appointmentDate =
        "Hospital is closed on Sundays. Please select another date.";
    }

   if (!form.appointmentDate) {
      validationErrors.appointmentDate =
        "Choose an appointment date.";
    } else {
      const today = getToday();
      const maxDate = getMaxBookingDate();

      if (form.appointmentDate < today) {
        validationErrors.appointmentDate =
          "Past appointment dates are not allowed.";
      } else if (form.appointmentDate > maxDate) {
        validationErrors.appointmentDate =
          "Appointments can only be booked within the next 7 days.";
      }
    }

    if (!form.symptoms.trim()) {
      validationErrors.symptoms =
        "Describe your symptoms briefly.";
    }

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    try {
      setBusy(true);
      setErrors({});

      const response = await bookToken({
        patientId: patient._id,
        departmentId: form.departmentId,
        doctorId: form.doctorId,
        appointmentDate: form.appointmentDate,
        symptoms: form.symptoms.trim(),
        priority: "normal",
        isWalkIn: isAdmin && walkIn,
      });

      const selectedDoctor = doctors.find(
        (doctor) => doctor._id === form.doctorId
      );

      const selectedDepartment = departments.find(
        (department) => department._id === form.departmentId
      );

      const confirmation = {
        ...response,
        doctorName: selectedDoctor?.name || "Selected doctor",
        departmentName:
          selectedDepartment?.name || "Selected department",
      };

      setBooked(confirmation);

      if (onBooked) {
        onBooked(confirmation);
      }
    } catch (error) {
      setErrors({
        form:
          error.response?.data?.message ||
          error.message ||
          "Booking failed. Please try again.",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleBookAnother = () => {
    setBooked(null);

    setForm({
      departmentId: "",
      doctorId: "",
      appointmentDate: getToday(),
      symptoms: "",
    });

    setErrors({});
  };

  // Token confirmation.
  if (booked) {
    return (
      <div className="rounded-2xl border border-green-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col items-center text-center">
          <div className="mb-4 rounded-full bg-green-100 p-4">
            <CheckCircle2 className="h-10 w-10 text-green-600" />
          </div>

          <h2 className="text-2xl font-bold text-gray-900">
            Token Booked Successfully!
          </h2>

          <p className="mt-2 text-sm text-gray-500">
            Your token and queue position have been generated.
          </p>

          <div className="mt-6 w-full rounded-xl bg-blue-50 p-5">
            <p className="text-sm font-medium text-blue-600">
              Your Token Number
            </p>

            <p className="mt-2 text-4xl font-bold text-blue-700">
              {booked.tokenId}
            </p>
          </div>

          <div className="mt-6 w-full space-y-4 text-left">
            <div className="flex justify-between gap-4">
              <span className="text-gray-500">Department</span>
              <span className="font-medium text-gray-900">
                {booked.departmentName}
              </span>
            </div>

            <div className="flex justify-between gap-4">
              <span className="text-gray-500">Doctor</span>
              <span className="font-medium text-gray-900">
                {booked.doctorName}
              </span>
            </div>

            <div className="flex justify-between gap-4">
              <span className="text-gray-500">Appointment Date</span>
              <span className="font-medium text-gray-900">
                {formatDate(form.appointmentDate)}
              </span>
            </div>

            <div className="flex justify-between gap-4">
              <span className="text-gray-500">Queue Position</span>
              <span className="font-medium text-gray-900">
                {booked.queuePosition ?? "Calculating"}
              </span>
            </div>

            <div className="flex justify-between gap-4">
              <span className="text-gray-500">Estimated Waiting</span>
              <span className="font-medium text-gray-900">
                {booked.estimatedWaitingTime ?? 0} minutes
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleBookAnother}
            className="mt-8 w-full rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white transition hover:bg-blue-700"
          >
            Book Another Token
          </button>
        </div>
      </div>
    );
  }

  // Booking form.
  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm"
    >
      <div>
        <h2 className="flex items-center gap-2 text-xl font-bold text-gray-900">
          <Ticket className="h-5 w-5 text-blue-600" />
          Appointment Details
        </h2>

        <p className="mt-1 text-sm text-gray-500">
          Select your department, doctor and appointment date to generate a token.
        </p>
      </div>

      {errors.form && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {errors.form}
        </div>
      )}

      {errors.patient && (
        <p className="text-sm text-red-600">{errors.patient}</p>
      )}

      {/* Department */}
      <div>
        <label className="mb-2 block text-sm font-medium text-gray-700">
          Department
        </label>

        <select
          value={form.departmentId}
          onChange={(e) => handleDepartmentChange(e.target.value)}
          disabled={loadingDepartments}
          className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
        >
          <option value="">
            {loadingDepartments
              ? "Loading departments..."
              : "Select department"}
          </option>

          {departments.map((department) => (
            <option key={department._id} value={department._id}>
              {department.name}
            </option>
          ))}
        </select>

        {errors.departmentId && (
          <p className="mt-1 text-sm text-red-600">
            {errors.departmentId}
          </p>
        )}
      </div>

      {/* Doctor */}
      <div>
        <label className="mb-2 block text-sm font-medium text-gray-700">
          Doctor
        </label>

        <select
          value={form.doctorId}
          onChange={(e) => handleDoctorChange(e.target.value)}
          disabled={!form.departmentId || loadingDoctors}
          className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
        >
          <option value="">
            {!form.departmentId
              ? "Select a department first"
              : loadingDoctors
                ? "Loading doctors..."
                : "Select doctor"}
          </option>

          {doctors.map((doctor) => (
            <option key={doctor._id} value={doctor._id}>
              {doctor.name}
              {doctor.specialization
                ? ` - ${doctor.specialization}`
                : ""}
            </option>
          ))}
        </select>

        {form.departmentId &&
          !loadingDoctors &&
          doctors.length === 0 && (
            <p className="mt-1 text-sm text-gray-500">
              No available doctors in this department.
            </p>
          )}

        {errors.doctorId && (
          <p className="mt-1 text-sm text-red-600">
            {errors.doctorId}
          </p>
        )}
      </div>

      {/* Appointment Date */}
      <div>
        <label className="mb-2 block text-sm font-medium text-gray-700">
          Appointment Date
        </label>

        <input
            type="date"
            min={getToday()}
            max={getMaxBookingDate()}
            value={form.appointmentDate}
            onChange={(e) =>
              updateField("appointmentDate", e.target.value)
            }
            className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />

        {errors.appointmentDate && (
          <p className="mt-1 text-sm text-red-600">
            {errors.appointmentDate}
          </p>
        )}
      </div>

      {/* Symptoms */}
      <div>
        <label className="mb-2 block text-sm font-medium text-gray-700">
          Symptoms / Reason for Visit
        </label>

        <textarea
          rows={4}
          value={form.symptoms}
          onChange={(e) => updateField("symptoms", e.target.value)}
          placeholder="Briefly describe your symptoms..."
          className="w-full resize-none rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
        />

        {errors.symptoms && (
          <p className="mt-1 text-sm text-red-600">
            {errors.symptoms}
          </p>
        )}
      </div>

      {/* Submit */}
      <button
        type="submit"
        disabled={busy || loadingDepartments}
        className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {busy ? (
          <>
            <Loader2 className="h-5 w-5 animate-spin" />
            Generating Token...
          </>
        ) : (
          <>
            <Ticket className="h-5 w-5" />
            Generate Token
          </>
        )}
      </button>
    </form>
  );
}
