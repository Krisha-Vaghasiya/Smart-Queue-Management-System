
import { useEffect, useMemo, useState } from "react";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  Stethoscope,
  Loader2,
} from "lucide-react";

import {
  listDoctors,
  updateDoctor,
  deleteDoctor,
} from "../../services/doctorService";
import {
  listSchedules,
  createSchedule,
  updateSchedule,
  deleteSchedule,
} from "../../services/scheduleService";
import { listDepartments } from "../../services/departmentService";
import { createStaff } from "../../services/authService";

const emptyForm = {
  name: "",
  email: "",
  password: "",
  departmentId: "",
  specialization: "",
  qualification: "",
  avgConsultationMinutes: 15,
};

const emptySchedule = {
  workingDays: [1, 2, 3, 4, 5, 6],
  startTime: "09:00",
  endTime: "17:00",
};

const getErrorMessage = (error) =>
  error.response?.data?.message ||
  error.message ||
  "Something went wrong.";

export default function ManageDoctors() {
  const [doctors, setDoctors] = useState([]);
  const [departments, setDepartments] = useState([]);

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState("");

  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [schedule, setSchedule] = useState(emptySchedule);

  const DAYS = [
  { label: "Monday", value: 1 },
  { label: "Tuesday", value: 2 },
  { label: "Wednesday", value: 3 },
  { label: "Thursday", value: 4 },
  { label: "Friday", value: 5 },
  { label: "Saturday", value: 6 },
  { label: "Sunday", value: 0 },
];

  // Load doctors and departments
  const loadData = async () => {
    try {
      setLoading(true);
      setError("");

      const [doctorData, departmentData] = await Promise.all([
        listDoctors(),
        listDepartments(),
      ]);

      setDoctors(Array.isArray(doctorData) ? doctorData : []);
      setDepartments(Array.isArray(departmentData) ? departmentData : []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Search doctors
  const filteredDoctors = useMemo(() => {
    const value = search.toLowerCase().trim();

    if (!value) return doctors;

    return doctors.filter((doctor) => {
      const departmentName =
        typeof doctor.departmentId === "object"
          ? doctor.departmentId?.name
          : "";

      return (
        doctor.name?.toLowerCase().includes(value) ||
        doctor.email?.toLowerCase().includes(value) ||
        doctor.specialization?.toLowerCase().includes(value) ||
        departmentName?.toLowerCase().includes(value)
      );
    });
  }, [doctors, search]);

  // Open add form
  const openAddForm = () => {
    setEditingId(null);
    setForm(emptyForm);
    setSchedule(emptySchedule);
    setError("");
    setNotice("");
    setShowForm(true);
  };

  // Open edit form
  const openEditForm = async (doctor) => {
  try {
    setError("");
    setNotice("");
    setEditingId(doctor._id);

    const doctorSchedules = await listSchedules(doctor._id);

    const schedules = Array.isArray(doctorSchedules)
      ? doctorSchedules
      : [];

    setForm({
      name: doctor.name || "",
      email: doctor.email || "",
      password: "",
      departmentId:
        typeof doctor.departmentId === "object"
          ? doctor.departmentId?._id || ""
          : doctor.departmentId || "",
      specialization: doctor.specialization || "",
      qualification: doctor.qualification || "",
      avgConsultationMinutes: doctor.avgConsultationMinutes || 15,
    });

    setSchedule({
      workingDays: schedules.map((item) => item.dayOfWeek),
      startTime: schedules[0]?.startTime || "09:00",
      endTime: schedules[0]?.endTime || "17:00",
    });

    setShowForm(true);
  } catch (err) {
    setEditingId(null);
    setError(getErrorMessage(err));
  }
};
  // Handle form inputs
  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // Add or update doctor
  const handleSave = async (e) => {
    e.preventDefault();

    setError("");
    setNotice("");

    if (!form.name.trim()) {
      setError("Please enter the doctor's name.");
      return;
    }

    if (!form.email.trim()) {
      setError("Please enter the doctor's email.");
      return;
    }

    if (!form.departmentId) {
      setError("Please select a department.");
      return;
    }

    // Validate doctor working schedule
    if (!schedule.workingDays.length) {
      setError("Please select at least one working day.");
      return;
    }

    if (!schedule.startTime || !schedule.endTime) {
      setError("Please enter the doctor's working hours.");
      return;
    }

    if (schedule.startTime >= schedule.endTime) {
      setError("End time must be later than start time.");
      return;
    }

    // Password is required only when adding a doctor
    if (!editingId && !form.password) {
      setError("Please enter a password for the doctor.");
      return;
    }

    if (!editingId && form.password.length < 6) {
      setError("Password must contain at least 6 characters.");
      return;
    }

    const consultationMinutes = Number(
      form.avgConsultationMinutes
    );

    if (
      !Number.isFinite(consultationMinutes) ||
      consultationMinutes < 1
    ) {
      setError("Average consultation time must be at least 1 minute.");
      return;
    }

    const doctorPayload = {
      name: form.name.trim(),
      email: form.email.trim().toLowerCase(),
      departmentId: form.departmentId,
      specialization: form.specialization.trim(),
      qualification: form.qualification.trim(),
      avgConsultationMinutes: consultationMinutes,
    };

    try {
      setBusy(true);

      if (editingId) {
  // Update existing doctor profile
  await updateDoctor(editingId, {
    ...doctorPayload,
    // Email is not changed in the linked login account here.
  });

  // Get the doctor's existing schedules
  const existingSchedules = await listSchedules(editingId);

  const schedules = Array.isArray(existingSchedules)
    ? existingSchedules
    : [];

  // Selected working days
  const selectedDays = new Set(
    schedule.workingDays.map(Number)
  );

  // Update or delete existing schedules
  const scheduleTasks = schedules.map((existing) => {
    if (selectedDays.has(Number(existing.dayOfWeek))) {
      return updateSchedule(existing._id, {
        dayOfWeek: existing.dayOfWeek,
        startTime: schedule.startTime,
        endTime: schedule.endTime,
        isActive: true,
      });
    }

    return deleteSchedule(existing._id);
  });

  // Create schedules for newly selected days
  const existingDays = new Set(
    schedules.map((item) => Number(item.dayOfWeek))
  );

  const newDays = schedule.workingDays.filter(
    (day) => !existingDays.has(Number(day))
  );

  newDays.forEach((dayOfWeek) => {
    scheduleTasks.push(
      createSchedule({
        doctorId: editingId,
        dayOfWeek,
        startTime: schedule.startTime,
        endTime: schedule.endTime,
        isActive: true,
      })
    );
  });

  await Promise.all(scheduleTasks);

  setNotice(
    "Doctor profile and working schedule updated successfully."
  );
} else {
      // Create doctor login account and profile
      const doctorResponse = await createStaff({
        ...doctorPayload,
        password: form.password,
        role: "doctor",
      });
      console.log("Doctor creation response:", doctorResponse);


      const doctorId = doctorResponse.doctorId;

      if (!doctorId) {
        throw new Error(
          "Doctor was created, but the Doctor ID was not returned."
        );
      }

      // Create a schedule for each selected working day
      await Promise.all(
        schedule.workingDays.map((dayOfWeek) =>
          createSchedule({
            doctorId,
            dayOfWeek,
            startTime: schedule.startTime,
            endTime: schedule.endTime,
            isActive: true,
          })
        )
      );

  setNotice(
    "Doctor account, profile, and working schedule created successfully."
  );
}

      setShowForm(false);
      setForm(emptyForm);
      setEditingId(null);
      setSchedule(emptySchedule);

      await loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  // Delete doctor
  const handleDelete = async (doctor) => {
    const confirmed = window.confirm(
      `Are you sure you want to remove Dr. ${doctor.name}?`
    );

    if (!confirmed) return;

    try {
      setRemoving(doctor._id);
      setError("");
      setNotice("");

      await deleteDoctor(doctor._id);

      setNotice("Doctor profile removed successfully.");
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setRemoving("");
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Manage Doctors
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Add, update, and manage hospital doctors.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddForm}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
        >
          <Plus size={18} />
          Add Doctor
        </button>
      </div>

      {/* Error Message */}
      {error && (
        <div className="flex items-start justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <span>{error}</span>

          <button type="button" onClick={() => setError("")}>
            <X size={18} />
          </button>
        </div>
      )}

      {/* Success Message */}
      {notice && (
        <div className="flex items-start justify-between gap-3 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
          <span>{notice}</span>

          <button type="button" onClick={() => setNotice("")}>
            <X size={18} />
          </button>
        </div>
      )}

      {/* Search */}
      <div className="relative max-w-md">
        <Search
          size={18}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
        />

        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search doctors..."
          className="w-full rounded-lg border border-gray-300 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
        />
      </div>

      {/* Doctor Table */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-sm text-gray-500">
            <Loader2 size={20} className="animate-spin" />
            Loading doctors...
          </div>
        ) : filteredDoctors.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <Stethoscope size={36} className="mb-3 text-gray-300" />

            <h3 className="font-semibold text-gray-800">
              No doctors found
            </h3>

            <p className="mt-1 text-sm text-gray-500">
              {search
                ? "Try another search term."
                : "Add your first doctor to get started."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-5 py-4 font-semibold">Doctor</th>
                  <th className="px-5 py-4 font-semibold">Department</th>
                  <th className="px-5 py-4 font-semibold">Specialization</th>
                  <th className="px-5 py-4 font-semibold">Consultation</th>
                  <th className="px-5 py-4 font-semibold">Availability</th>
                  <th className="px-5 py-4 text-right font-semibold">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {filteredDoctors.map((doctor) => {
                  const departmentName =
                    typeof doctor.departmentId === "object"
                      ? doctor.departmentId?.name
                      : departments.find(
                          (department) =>
                            department._id === doctor.departmentId
                        )?.name || "Not assigned";

                  return (
                    <tr key={doctor._id} className="hover:bg-gray-50">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-gray-900">
                          Dr. {doctor.name}
                        </p>

                        <p className="mt-1 text-xs text-gray-500">
                          {doctor.email || "No email"}
                        </p>
                      </td>

                      <td className="px-5 py-4 text-gray-700">
                        {departmentName}
                      </td>

                      <td className="px-5 py-4 text-gray-700">
                        <p>{doctor.specialization || "—"}</p>

                        {doctor.qualification && (
                          <p className="mt-1 text-xs text-gray-500">
                            {doctor.qualification}
                          </p>
                        )}
                      </td>

                      <td className="px-5 py-4 text-gray-700">
                        {doctor.avgConsultationMinutes || 15} min
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                            doctor.isAvailable
                              ? "bg-green-100 text-green-700"
                              : "bg-gray-100 text-gray-600"
                          }`}
                        >
                          {doctor.isAvailable
                            ? "Available"
                            : "Unavailable"}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => openEditForm(doctor)}
                            title="Edit doctor"
                            className="rounded-lg border border-gray-200 p-2 text-blue-600 hover:bg-blue-50"
                          >
                            <Pencil size={16} />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDelete(doctor)}
                            disabled={removing === doctor._id}
                            title="Remove doctor"
                            className="rounded-lg border border-gray-200 p-2 text-red-600 hover:bg-red-50 disabled:opacity-50"
                          >
                            {removing === doctor._id ? (
                              <Loader2
                                size={16}
                                className="animate-spin"
                              />
                            ) : (
                              <Trash2 size={16} />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Doctor Form */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div className="my-auto w-full max-w-2xl rounded-xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
              <div>
                <h2 className="text-lg font-bold text-gray-900">
                  {editingId ? "Edit Doctor" : "Add Doctor"}
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  {editingId
                    ? "Update the doctor's profile details."
                    : "Enter doctor details and create login credentials."}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowForm(false)}
                disabled={busy}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-5 p-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {/* Full Name */}
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    Full Name *
                  </label>

                  <input
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    required
                    placeholder="Enter doctor name"
                    className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                </div>

                {/* Email */}
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    Email *
                  </label>

                  <input
                    type="email"
                    name="email"
                    value={form.email}
                    onChange={handleChange}
                    required
                    disabled={!!editingId}
                    placeholder="doctor@example.com"
                    className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100 disabled:text-gray-500"
                  />

                  {editingId && (
                    <p className="mt-1 text-xs text-gray-500">
                      Login email cannot be changed here.
                    </p>
                  )}
                </div>

                {/* Password - only for new doctor */}
                {!editingId && (
                  <div className="sm:col-span-2">
                    <label className="mb-1.5 block text-sm font-medium text-gray-700">
                      Login Password *
                    </label>

                    <input
                      type="password"
                      name="password"
                      value={form.password}
                      onChange={handleChange}
                      required
                      minLength={6}
                      autoComplete="new-password"
                      placeholder="Enter password (minimum 6 characters)"
                      className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                    />

                    <p className="mt-1 text-xs text-gray-500">
                      The doctor will use this password to log in to QTrack.
                    </p>
                  </div>
                )}

                {/* Department */}
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    Department *
                  </label>

                  <select
                    name="departmentId"
                    value={form.departmentId}
                    onChange={handleChange}
                    required
                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  >
                    <option value="">Select department</option>

                    {departments.map((department) => (
                      <option
                        key={department._id}
                        value={department._id}
                      >
                        {department.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Specialization */}
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    Specialization
                  </label>

                  <input
                    name="specialization"
                    value={form.specialization}
                    onChange={handleChange}
                    placeholder="e.g. Cardiologist"
                    className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                </div>

                {/* Qualification */}
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    Qualification
                  </label>

                  <input
                    name="qualification"
                    value={form.qualification}
                    onChange={handleChange}
                    placeholder="e.g. MBBS, MD"
                    className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                </div>

                {/* Average Consultation */}
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    Average Consultation (minutes) *
                  </label>

                  <input
                    type="number"
                    name="avgConsultationMinutes"
                    value={form.avgConsultationMinutes}
                    onChange={handleChange}
                    min="1"
                    required
                    className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                </div>

                {/* Doctor Working Schedule */}
                <div className="sm:col-span-2 border-t border-gray-200 pt-5">
                  <h3 className="text-sm font-semibold text-gray-900">
                    Doctor Working Schedule
                  </h3>

                  <p className="mt-1 text-xs text-gray-500">
                    Select the days and working hours for this doctor.
                  </p>

                  {/* Working Days */}
                  <div className="mt-4">
                    <label className="mb-2 block text-sm font-medium text-gray-700">
                      Working Days *
                    </label>

                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                      {DAYS.map((day) => (
                        <label
                          key={day.value}
                          className="flex items-center gap-2 rounded-lg border border-gray-200 p-3 text-sm"
                        >
                          <input
                            type="checkbox"
                            checked={schedule.workingDays.includes(day.value)}
                            onChange={(e) => {
                              setSchedule((previous) => ({
                                ...previous,
                                workingDays: e.target.checked
                                  ? [...previous.workingDays, day.value]
                                  : previous.workingDays.filter(
                                      (value) => value !== day.value
                                    ),
                              }));
                            }}
                            className="h-4 w-4 rounded border-gray-300 text-blue-600"
                          />

                          {day.label}
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* Working Hours */}
                  <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-gray-700">
                        Start Time *
                      </label>

                      <input
                        type="time"
                        value={schedule.startTime}
                        onChange={(e) =>
                          setSchedule((previous) => ({
                            ...previous,
                            startTime: e.target.value,
                          }))
                        }
                        required
                        className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm"
                      />
                    </div>

                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-gray-700">
                        End Time *
                      </label>

                      <input
                        type="time"
                        value={schedule.endTime}
                        onChange={(e) =>
                          setSchedule((previous) => ({
                            ...previous,
                            endTime: e.target.value,
                          }))
                        }
                        required
                        className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm"
                      />
                    </div>
                  </div>

                  
                </div>
              </div>

              {/* Form Buttons */}
              <div className="flex justify-end gap-3 border-t border-gray-100 pt-4">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  disabled={busy}
                  className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {busy && (
                    <Loader2 size={16} className="animate-spin" />
                  )}

                  {busy
                    ? "Saving..."
                    : editingId
                      ? "Update Doctor"
                      : "Create Doctor Account"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
