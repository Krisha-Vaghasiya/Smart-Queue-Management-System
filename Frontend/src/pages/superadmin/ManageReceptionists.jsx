
import { useEffect, useMemo, useState } from "react";
import {
  Plus,
  Search,
  Trash2,
  X,
  Users,
  Loader2,
  UserCheck,
  UserX,
} from "lucide-react";

import { createStaff } from "../../services/authService";
import {
  listReceptionists,
  updateReceptionistStatus,
  deleteReceptionist,
} from "../../services/receptionistService";

const emptyForm = {
  email: "",
  password: "",
};

const getErrorMessage = (error) =>
  error.response?.data?.message ||
  error.message ||
  "Something went wrong.";

export default function ManageReceptionists() {
  const [receptionists, setReceptionists] = useState([]);

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState("");
  const [updating, setUpdating] = useState("");

  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Load receptionist accounts
  const loadData = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await listReceptionists();

      setReceptionists(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Search receptionists by email
  const filteredReceptionists = useMemo(() => {
    const value = search.toLowerCase().trim();

    if (!value) return receptionists;

    return receptionists.filter((item) =>
      item.email?.toLowerCase().includes(value)
    );
  }, [receptionists, search]);

  // Open create form
  const openAddForm = () => {
    setForm(emptyForm);
    setError("");
    setNotice("");
    setShowForm(true);
  };

  // Handle form inputs
  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // Create receptionist account
  const handleSave = async (e) => {
    e.preventDefault();

    setError("");
    setNotice("");

    const email = form.email.trim().toLowerCase();

    if (!email) {
      setError("Please enter an email address.");
      return;
    }

    if (!form.password || form.password.length < 6) {
      setError("Password must contain at least 6 characters.");
      return;
    }

    try {
      setBusy(true);

      await createStaff({
        email,
        password: form.password,
        role: "receptionist",
      });

      setNotice("Receptionist account created successfully.");
      setShowForm(false);
      setForm(emptyForm);

      await loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  // Activate or deactivate receptionist
  const handleStatusChange = async (receptionist) => {
    const nextStatus = !receptionist.isActive;

    const confirmed = window.confirm(
      `Are you sure you want to ${
        nextStatus ? "activate" : "deactivate"
      } ${receptionist.email}?`
    );

    if (!confirmed) return;

    try {
      setUpdating(receptionist._id);
      setError("");
      setNotice("");

      await updateReceptionistStatus(
        receptionist._id,
        nextStatus
      );

      setNotice(
        `Receptionist ${
          nextStatus ? "activated" : "deactivated"
        } successfully.`
      );

      await loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setUpdating("");
    }
  };

  // Delete receptionist account permanently
  const handleDelete = async (receptionist) => {
    const confirmed = window.confirm(
      `Are you sure you want to permanently delete ${receptionist.email}?`
    );

    if (!confirmed) return;

    try {
      setRemoving(receptionist._id);
      setError("");
      setNotice("");

      await deleteReceptionist(receptionist._id);

      setNotice("Receptionist account deleted successfully.");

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
            Manage Receptionists
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Create and manage hospital receptionist accounts.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddForm}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
        >
          <Plus size={18} />
          Add Receptionist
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
          placeholder="Search receptionists by email..."
          className="w-full rounded-lg border border-gray-300 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
        />
      </div>

      {/* Receptionist Table */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-sm text-gray-500">
            <Loader2 size={20} className="animate-spin" />
            Loading receptionists...
          </div>
        ) : filteredReceptionists.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <Users size={36} className="mb-3 text-gray-300" />

            <h3 className="font-semibold text-gray-800">
              No receptionists found
            </h3>

            <p className="mt-1 text-sm text-gray-500">
              {search
                ? "Try another search term."
                : "Add your first receptionist to get started."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-5 py-4 font-semibold">
                    Email
                  </th>

                  <th className="px-5 py-4 font-semibold">
                    Role
                  </th>

                  <th className="px-5 py-4 font-semibold">
                    Status
                  </th>

                  <th className="px-5 py-4 font-semibold">
                    Created At
                  </th>

                  <th className="px-5 py-4 text-right font-semibold">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {filteredReceptionists.map((receptionist) => (
                  <tr
                    key={receptionist._id}
                    className="hover:bg-gray-50"
                  >
                    <td className="px-5 py-4 font-medium text-gray-900">
                      {receptionist.email}
                    </td>

                    <td className="px-5 py-4 capitalize text-gray-700">
                      {receptionist.role}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                          receptionist.isActive
                            ? "bg-green-100 text-green-700"
                            : "bg-red-100 text-red-700"
                        }`}
                      >
                        {receptionist.isActive
                          ? "Active"
                          : "Inactive"}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-gray-600">
                      {receptionist.createdAt
                        ? new Date(
                            receptionist.createdAt
                          ).toLocaleDateString()
                        : "—"}
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            handleStatusChange(receptionist)
                          }
                          disabled={
                            updating === receptionist._id ||
                            removing === receptionist._id
                          }
                          title={
                            receptionist.isActive
                              ? "Deactivate account"
                              : "Activate account"
                          }
                          className={`rounded-lg border p-2 disabled:opacity-50 ${
                            receptionist.isActive
                              ? "border-orange-200 text-orange-600 hover:bg-orange-50"
                              : "border-green-200 text-green-600 hover:bg-green-50"
                          }`}
                        >
                          {updating === receptionist._id ? (
                            <Loader2
                              size={16}
                              className="animate-spin"
                            />
                          ) : receptionist.isActive ? (
                            <UserX size={16} />
                          ) : (
                            <UserCheck size={16} />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDelete(receptionist)}
                          disabled={
                            removing === receptionist._id ||
                            updating === receptionist._id
                          }
                          title="Delete receptionist"
                          className="rounded-lg border border-gray-200 p-2 text-red-600 hover:bg-red-50 disabled:opacity-50"
                        >
                          {removing === receptionist._id ? (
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
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Receptionist Form */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div className="my-auto w-full max-w-lg rounded-xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
              <div>
                <h2 className="text-lg font-bold text-gray-900">
                  Add Receptionist
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  Create login credentials for a receptionist.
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
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Email Address *
                </label>

                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  required
                  placeholder="receptionist@example.com"
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div>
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
                  placeholder="Minimum 6 characters"
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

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

                  {busy ? "Creating..." : "Create Account"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
