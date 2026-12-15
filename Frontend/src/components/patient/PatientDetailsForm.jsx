
import { useEffect, useState } from 'react';

const BLOOD_GROUPS = [
  'A+', 'A-', 'B+', 'B-',
  'O+', 'O-', 'AB+', 'AB-',
];

const emptyForm = {
  fullName: '',
  age: '',
  bloodGroup: '',
  phone: '',
  address: '',
  email: '',
};

export default function PatientDetailsForm({
  initial,
  onSubmit,
  submitLabel = 'Save details',
  showEmail = false,
  busy = false,
  requireBloodGroup = true,
  requireAddress = true,
}) {
  const [form, setForm] = useState({ ...emptyForm, ...(initial || {}) });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    setForm({ ...emptyForm, ...(initial || {}) });
  }, [initial]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const validate = () => {
    const newErrors = {};

    if (!form.fullName.trim() || form.fullName.trim().length < 3) {
      newErrors.fullName = 'Enter the full name';
    }

    const age = Number(form.age);
    if (form.age === '' || Number.isNaN(age) || age < 0 || age > 120) {
      newErrors.age = 'Enter a valid age between 0 and 120';
    }

    if (requireBloodGroup && !form.bloodGroup) {
      newErrors.bloodGroup = 'Select a blood group';
    }

    if (!/^[0-9+\-\s]{7,15}$/.test(form.phone || '')) {
      newErrors.phone = 'Enter a valid phone number';
    }

    if (requireAddress && form.address.trim().length < 5) {
      newErrors.address = 'Enter the address';
    }

    if (
      showEmail &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email || '')
    ) {
      newErrors.email = 'Enter a valid email';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validate()) return;

    await onSubmit({
      ...form,
      fullName: form.fullName.trim(),
      age: Number(form.age),
    });
  };

  const inputClass =
    'mt-1.5 w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100';

  const errorClass = 'mt-1 text-xs text-red-600';

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="fullName" className="text-sm font-medium text-gray-700">
            Full Name
          </label>
          <input
            id="fullName"
            name="fullName"
            value={form.fullName}
            onChange={handleChange}
            placeholder="Patient full name"
            className={inputClass}
          />
          {errors.fullName && <p className={errorClass}>{errors.fullName}</p>}
        </div>

        <div>
          <label htmlFor="age" className="text-sm font-medium text-gray-700">
            Age
          </label>
          <input
            id="age"
            name="age"
            type="number"
            min="0"
            max="120"
            value={form.age}
            onChange={handleChange}
            placeholder="32"
            className={inputClass}
          />
          {errors.age && <p className={errorClass}>{errors.age}</p>}
        </div>

        <div>
          <label htmlFor="bloodGroup" className="text-sm font-medium text-gray-700">
            Blood Group
          </label>
          <select
            id="bloodGroup"
            name="bloodGroup"
            value={form.bloodGroup}
            onChange={handleChange}
            className={inputClass}
          >
            <option value="">Select blood group</option>
            {BLOOD_GROUPS.map((group) => (
              <option key={group} value={group}>
                {group}
              </option>
            ))}
          </select>
          {errors.bloodGroup && <p className={errorClass}>{errors.bloodGroup}</p>}
        </div>

        <div>
          <label htmlFor="phone" className="text-sm font-medium text-gray-700">
            Phone Number
          </label>
          <input
            id="phone"
            name="phone"
            value={form.phone}
            onChange={handleChange}
            placeholder="+91 98765 43210"
            className={inputClass}
          />
          {errors.phone && <p className={errorClass}>{errors.phone}</p>}
        </div>
      </div>

      {showEmail && (
        <div>
          <label htmlFor="patientEmail" className="text-sm font-medium text-gray-700">
            Email
          </label>
          <input
            id="patientEmail"
            name="email"
            type="email"
            value={form.email}
            onChange={handleChange}
            placeholder="patient@example.com"
            className={inputClass}
          />
          {errors.email && <p className={errorClass}>{errors.email}</p>}
        </div>
      )}

      <div>
        <label htmlFor="address" className="text-sm font-medium text-gray-700">
          Address
        </label>
        <textarea
          id="address"
          name="address"
          rows={3}
          value={form.address}
          onChange={handleChange}
          placeholder="House, street, city"
          className={inputClass}
        />
        {errors.address && <p className={errorClass}>{errors.address}</p>}
      </div>

      <button
        type="submit"
        disabled={busy}
        className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {busy ? 'Saving...' : submitLabel}
      </button>
    </form>
  );
}
