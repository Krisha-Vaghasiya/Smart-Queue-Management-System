
import { useEffect, useState } from 'react';
import { CheckCircle2, UserRound, HeartPulse, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { listPatients, updatePatient } from '../../services/patientService';
import PatientDetailsForm from '../../components/patient/PatientDetailsForm';

export default function Profile() {
  const { user } = useAuth();

  const [patient, setPatient] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const loadProfile = async () => {
      try {
        setLoading(true);
        setError('');

        const response = await listPatients();
        const patients = Array.isArray(response)
          ? response
          : response.data || [];

        setPatient(patients[0] || null);
      } catch (err) {
        setError(
          err.response?.data?.message ||
          'Unable to load patient profile.'
        );
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, []);

  const saveDetails = async (values) => {
    if (!patient?._id) {
      setError('Patient profile not found. Please contact the administrator.');
      return;
    }

    try {
      setBusy(true);
      setError('');
      setNotice('');

      const { fullName, age, bloodGroup, phone, address } = values;

      const response = await updatePatient(patient._id, {
        fullName,
        age,
        bloodGroup,
        phone,
        address,
      });

      const updatedPatient = response.data || response;
      setPatient(updatedPatient);
      setNotice('Your profile has been updated successfully.');
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to update your profile. Please try again.'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">

      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          My Profile
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          Manage your account and personal information.
        </p>
      </div>

      {/* Success Message */}
      {notice && (
        <div className="flex items-center gap-2 rounded-lg bg-green-50 px-4 py-3 text-sm font-medium text-green-700">
          <CheckCircle2 size={18} />
          {notice}
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">
          {error}
        </div>
      )}

      {/* Account Information */}
      <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="mb-5 flex items-center gap-3">
          <div className="rounded-lg bg-blue-50 p-2.5 text-blue-600">
            <UserRound size={22} />
          </div>

          <div>
            <h2 className="font-semibold text-gray-900">
              Account Information
            </h2>
            <p className="text-sm text-gray-500">
              Your registered account details
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <p className="text-sm text-gray-500">Full Name</p>
            <p className="mt-1 font-medium text-gray-900">
              {patient?.fullName || 'Not available'}
            </p>
          </div>

          <div>
            <p className="text-sm text-gray-500">Email Address</p>
            <p className="mt-1 font-medium text-gray-900">
              {user?.email || 'Not available'}
            </p>
          </div>

          <div>
            <p className="text-sm text-gray-500">Account Role</p>
            <p className="mt-1 font-medium capitalize text-gray-900">
              {user?.role || 'Patient'}
            </p>
          </div>
        </div>
      </section>

      {/* Patient Information */}
      <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="mb-5 flex items-center gap-3">
          <div className="rounded-lg bg-green-50 p-2.5 text-green-600">
            <HeartPulse size={22} />
          </div>

          <div>
            <h2 className="font-semibold text-gray-900">
              Patient Information
            </h2>
            <p className="text-sm text-gray-500">
              Update your personal and medical details
            </p>
          </div>
        </div>

        {loading ? (
          <div className="space-y-4 animate-pulse">
            <div className="h-10 rounded-lg bg-gray-100" />
            <div className="h-10 rounded-lg bg-gray-100" />
            <div className="h-10 rounded-lg bg-gray-100" />
            <div className="h-24 rounded-lg bg-gray-100" />
          </div>
        ) : patient ? (
          <PatientDetailsForm
            initial={patient}
            busy={busy}
            submitLabel="Update Patient Details"
            onSubmit={saveDetails}
          />
        ) : (
          <p className="text-sm text-gray-500">
            Your patient information has not been created yet.
            Please contact the administrator.
          </p>
        )}
      </section>

      {/* Security Information */}
      <section className="flex items-start gap-3 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="rounded-lg bg-blue-50 p-2.5 text-blue-600">
          <ShieldCheck size={22} />
        </div>

        <div>
          <h2 className="font-semibold text-gray-900">
            Account Security
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Your account is protected using secure authentication.
            Use "Forgot password" on the login page if you need to reset your password.
          </p>
        </div>
      </section>

    </div>
  );
}
