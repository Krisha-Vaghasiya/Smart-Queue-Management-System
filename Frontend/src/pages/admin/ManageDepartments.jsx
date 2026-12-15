
import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Building2, X } from "lucide-react";

import {
  listDepartments,
  createDepartment,
  updateDepartment,
  deleteDepartment,
} from "../../services/departmentService";

import { listDoctors } from "../../services/doctorService";

const emptyForm = {
  name: "",
  description: "",
  location: "",
  isActive: true,
};

export default function ManageDepartments() {
  const [departments, setDepartments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState(null);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Load departments and doctors
  const loadData = async () => {
    try {
      setLoading(true);
      setError("");

      const [departmentData, doctorData] = await Promise.all([
        listDepartments(),
        listDoctors(),
      ]);

      setDepartments(
        Array.isArray(departmentData) ? departmentData : []
      );

      setDoctors(
        Array.isArray(doctorData) ? doctorData : []
      );
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to load departments."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Update form fields
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  // Add or update department
  const handleSave = async (e) => {
    e.preventDefault();

    if (!form.name.trim()) {
      setError("Department name is required.");
      return;
    }

    try {
      setBusy(true);
      setError("");
      setNotice("");

      const payload = {
        name: form.name.trim(),
        description: form.description.trim(),
        location: form.location.trim(),
        isActive: form.isActive,
      };

      if (form._id) {
        await updateDepartment(form._id, payload);
        setNotice("Department updated successfully.");
      } else {
        await createDepartment(payload);
        setNotice("Department created successfully.");
      }

      setForm(null);
      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to save department."
      );
    } finally {
      setBusy(false);
    }
  };

  // Toggle department status
  const handleToggleActive = async (department) => {
    try {
      setError("");
      setNotice("");

      await updateDepartment(department._id, {
        isActive: !department.isActive,
      });

      setNotice("Department status updated.");
      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to update department status."
      );
    }
  };

  // Delete department
  const handleDelete = async () => {
    if (!removing) return;

    try {
      setBusy(true);
      setError("");
      setNotice("");

      await deleteDepartment(removing._id);

      setRemoving(null);
      setNotice("Department deleted successfully.");

      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to delete department."
      );
      setRemoving(null);
    } finally {
      setBusy(false);
    }
  };

  // Count doctors in a department
  const getDoctorCount = (departmentId) => {
    return doctors.filter((doctor) => {
      const doctorDepartment =
        doctor.departmentId?._id || doctor.departmentId;

      return String(doctorDepartment) === String(departmentId);
    }).length;
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Manage Departments
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage hospital departments and their availability.
          </p>
        </div>

        <button
          onClick={() => {
            setForm({ ...emptyForm });
            setError("");
          }}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
        >
          <Plus size={18} />
          Add Department
        </button>
      </div>

      {/* Notice */}
      {notice && (
        <div className="rounded-lg bg-green-50 px-4 py-3 text-sm text-green-700">
          {notice}
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="flex items-start justify-between gap-3 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
          <span>{error}</span>
          <button onClick={() => setError("")}>
            <X size={17} />
          </button>
        </div>
      )}

      {/* Department Cards */}
      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="h-52 animate-pulse rounded-xl border bg-gray-100"
            />
          ))}
        </div>
      ) : departments.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 bg-white py-16 text-center">
          <Building2
            size={42}
            className="mx-auto text-gray-400"
          />
          <h3 className="mt-3 font-semibold text-gray-800">
            No departments found
          </h3>
          <p className="mt-1 text-sm text-gray-500">
            Add your first hospital department to get started.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {departments.map((department) => {
            const doctorCount = getDoctorCount(department._id);

            return (
              <div
                key={department._id}
                className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
              >
                {/* Card Header */}
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-bold text-gray-900">
                      {department.name}
                    </h3>

                    <p className="mt-1 text-xs text-gray-500">
                      {department.location || "Hospital block"}
                    </p>
                  </div>

                  <label className="flex shrink-0 cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={department.isActive !== false}
                      onChange={() =>
                        handleToggleActive(department)
                      }
                      className="h-4 w-4 accent-blue-600"
                    />
                    <span className="text-xs text-gray-600">
                      Active
                    </span>
                  </label>
                </div>

                {/* Description */}
                <p className="mt-4 min-h-12 text-sm leading-relaxed text-gray-600">
                  {department.description ||
                    "No description provided."}
                </p>

                {/* Department Information */}
                <div className="mt-4 flex items-center justify-between">
                  <span className="text-xs font-medium text-gray-500">
                    {doctorCount} doctors
                  </span>

                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      department.isActive === false
                        ? "bg-gray-100 text-gray-600"
                        : "bg-green-100 text-green-700"
                    }`}
                  >
                    {department.isActive === false
                      ? "Inactive"
                      : "Active"}
                  </span>
                </div>

                {/* Actions */}
                <div className="mt-4 flex justify-end gap-2 border-t border-gray-100 pt-3">
                  <button
                    onClick={() => {
                      setForm({ ...department });
                      setError("");
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-blue-600 hover:bg-blue-50"
                  >
                    <Pencil size={15} />
                    Edit
                  </button>

                  <button
                    onClick={() => {
                      setRemoving(department);
                      setError("");
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
                  >
                    <Trash2 size={15} />
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Department Modal */}
      {form && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-900">
                {form._id ? "Edit Department" : "Add Department"}
              </h2>

              <button
                onClick={() => setForm(null)}
                className="rounded-lg p-1 text-gray-500 hover:bg-gray-100"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Department Name
                </label>
                <input
                  type="text"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Cardiology"
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Description
                </label>
                <textarea
                  name="description"
                  rows={3}
                  value={form.description || ""}
                  onChange={handleChange}
                  placeholder="Heart and vascular care"
                  className="w-full resize-none rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Location
                </label>
                <input
                  type="text"
                  name="location"
                  value={form.location || ""}
                  onChange={handleChange}
                  placeholder="Block A, 2nd floor"
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-gray-700">
                <input
                  type="checkbox"
                  name="isActive"
                  checked={form.isActive !== false}
                  onChange={handleChange}
                  className="h-4 w-4 accent-blue-600"
                />
                Accepting appointments
              </label>

              <div className="flex justify-end gap-3 border-t border-gray-100 pt-4">
                <button
                  type="button"
                  onClick={() => setForm(null)}
                  className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {busy ? "Saving..." : "Save Department"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {removing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-bold text-gray-900">
              Delete {removing.name}?
            </h2>

            <p className="mt-2 text-sm text-gray-600">
              Are you sure you want to delete this department?
              Departments with assigned doctors cannot be deleted.
            </p>

            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => setRemoving(null)}
                disabled={busy}
                className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>

              <button
                onClick={handleDelete}
                disabled={busy}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {busy ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
