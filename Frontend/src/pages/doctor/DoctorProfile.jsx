
import { useEffect, useState } from "react";
import {
  Stethoscope,
  Mail,
  BadgeCheck,
  Pencil,
  X,
  Save,
  Loader2,
  Building2,
  GraduationCap,
  Clock,
  User,
} from "lucide-react";

import useDoctorQueue from "../../hooks/useDoctorQueue";
import { updateDoctor } from "../../services/doctorService";

export default function DoctorProfile() {
  const { doctor, loading, error, reload } = useDoctorQueue();

  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState("");
  const [formError, setFormError] = useState("");

  const [form, setForm] = useState({
    name: "",
    email: "",
    specialization: "",
    qualification: "",
  });

  // Fill the form whenever the doctor profile loads or refreshes.
  useEffect(() => {
    if (doctor) {
      setForm({
        name: doctor.name || "",
        email: doctor.email || "",
        specialization: doctor.specialization || "",
        qualification: doctor.qualification || "",
      });
    }
  }, [doctor]);

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const handleCancel = () => {
    setForm({
      name: doctor.name || "",
      email: doctor.email || "",
      specialization: doctor.specialization || "",
      qualification: doctor.qualification || "",
    });

    setIsEditing(false);
    setFormError("");
    setSuccess("");
  };

  const handleSave = async (e) => {
    e.preventDefault();

    setFormError("");
    setSuccess("");

    if (!form.name.trim() || !form.email.trim()) {
      setFormError("Name and email are required.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setFormError("Please enter a valid email address.");
      return;
    }

    try {
      setSaving(true);

      await updateDoctor(doctor._id, {
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        specialization: form.specialization.trim(),
        qualification: form.qualification.trim(),
      });

      await reload();

      setIsEditing(false);
      setSuccess("Profile updated successfully.");
    } catch (err) {
      setFormError(
        err.response?.data?.message || "Unable to update profile."
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <p className="p-6 text-gray-500">Loading profile...</p>
    );
  }

  if (!doctor) {
    return (
      <div className="p-6">
        <h1 className="text-2xl font-bold">Profile</h1>

        <div className="mt-6 rounded-xl border border-gray-200 bg-white p-6">
          <Stethoscope className="mb-3 h-8 w-8 text-blue-600" />

          <h2 className="font-semibold">
            No doctor profile linked
          </h2>

          <p className="mt-2 text-sm text-gray-500">
            Your account is not linked to a doctor record.
            Contact the hospital administrator.
          </p>

          {error && (
            <p className="mt-3 text-sm text-red-600">
              {error}
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">
            Profile
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            View and manage your professional information.
          </p>
        </div>

        {!isEditing && (
          <button
            type="button"
            onClick={() => {
              setSuccess("");
              setFormError("");
              setIsEditing(true);
            }}
            className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
          >
            <Pencil className="h-4 w-4" />
            Edit Profile
          </button>
        )}
      </div>

      {success && (
        <p className="mt-5 rounded-lg bg-green-50 px-4 py-3 text-sm text-green-700">
          {success}
        </p>
      )}

      {formError && (
        <p className="mt-5 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">
          {formError}
        </p>
      )}

      <div className="mt-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        {/* Doctor heading */}
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
            <Stethoscope className="h-7 w-7" />
          </div>

          <div>
            <h2 className="text-xl font-bold text-gray-800">
              {doctor.name || "—"}
            </h2>

            <p className="text-sm text-gray-500">
              {doctor.specialization || "Consultant"}
            </p>
          </div>
        </div>

        {/* Edit form */}
        {isEditing ? (
          <form onSubmit={handleSave} className="mt-7">
            <h3 className="mb-4 font-semibold text-gray-800">
              Edit Personal Details
            </h3>

            <div className="grid gap-4 sm:grid-cols-2">
              <InputField
                label="Full Name"
                name="name"
                value={form.name}
                onChange={handleChange}
                icon={User}
                required
              />

              <InputField
                label="Email Address"
                name="email"
                type="email"
                value={form.email}
                onChange={handleChange}
                icon={Mail}
                required
              />

              <InputField
                label="Specialization"
                name="specialization"
                value={form.specialization}
                onChange={handleChange}
                icon={Stethoscope}
              />

              <InputField
                label="Qualification"
                name="qualification"
                value={form.qualification}
                onChange={handleChange}
                icon={GraduationCap}
              />
            </div>

            <p className="mt-4 rounded-lg bg-blue-50 p-3 text-xs text-blue-700">
              Your email address is also used for login. Changing
              it will update your linked login account.
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={saving}
                className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}

                {saving ? "Saving..." : "Save Changes"}
              </button>

              <button
                type="button"
                onClick={handleCancel}
                disabled={saving}
                className="flex items-center justify-center gap-2 rounded-xl border border-gray-300 px-5 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-60"
              >
                <X className="h-4 w-4" />
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <>
            {/* Personal and professional details */}
            <div className="mt-7">
              <h3 className="mb-4 font-semibold text-gray-800">
                Personal & Professional Details
              </h3>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field
                  label="Full Name"
                  value={doctor.name}
                  icon={User}
                />

                <Field
                  label="Email Address"
                  value={doctor.email}
                  icon={Mail}
                />

                <Field
                  label="Specialization"
                  value={doctor.specialization}
                  icon={Stethoscope}
                />

                <Field
                  label="Qualification"
                  value={doctor.qualification}
                  icon={GraduationCap}
                />
              </div>
            </div>

            {/* Hospital-managed details */}
            <div className="mt-8">
              <h3 className="mb-4 font-semibold text-gray-800">
                Hospital Details
              </h3>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field
                  label="Department"
                  value={doctor.departmentId?.name}
                  icon={Building2}
                />

                <Field
                  label="Availability"
                  value={
                    doctor.isAvailable === false
                      ? "Unavailable"
                      : "Available"
                  }
                  icon={BadgeCheck}
                />

                <Field
                  label="Average Consultation Time"
                  value={
                    doctor.avgConsultationMinutes
                      ? `${doctor.avgConsultationMinutes} minutes`
                      : "—"
                  }
                  icon={Clock}
                />
              </div>
            </div>

            <p className="mt-6 rounded-xl bg-gray-50 px-4 py-3 text-xs text-gray-500">
              Department and consultation settings are managed
              by hospital administration. Your availability is
              managed through your working schedule.
            </p>
          </>
        )}
      </div>
    </div>
  );
}

function Field({ label, value, icon: Icon }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-3">
      <p className="flex items-center gap-1.5 text-xs text-gray-500">
        {Icon && <Icon className="h-3 w-3" />}
        {label}
      </p>

      <p className="mt-1 break-words text-sm font-semibold text-gray-800">
        {value || "—"}
      </p>
    </div>
  );
}

function InputField({
  label,
  name,
  value,
  onChange,
  icon: Icon,
  type = "text",
  required = false,
}) {
  return (
    <div>
      <label className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-gray-700">
        {Icon && <Icon className="h-4 w-4 text-gray-500" />}
        {label}
      </label>

      <input
        type={type}
        name={name}
        value={value}
        onChange={onChange}
        required={required}
        className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
      />
    </div>
  );
}
