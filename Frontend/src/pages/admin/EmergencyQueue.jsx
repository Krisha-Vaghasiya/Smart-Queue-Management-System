
import {
  AlertTriangle,
  Clock,
  HeartPulse,
  RefreshCw,
  Siren,
} from 'lucide-react';

import useEmergencyBoard from '../../hooks/useEmergencyBoard';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import EmergencyCaseForm from '../../components/emergency/EmergencyCaseForm';
import EmergencyCaseList from '../../components/emergency/EmergencyCaseList';

export default function EmergencyQueue() {
  const { cases, stats, loading, error, reload } =
    useEmergencyBoard();

  return (
    <div>
      <PageHeader
        title="Emergency Token"
        description="Register an emergency patient without creating a normal appointment."
        action={
          <button
            type="button"
            onClick={reload}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw
              className={`h-4 w-4 ${
                loading ? 'animate-spin' : ''
              }`}
            />
            Refresh
          </button>
        }
      />

      {error && (
        <div className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={Siren}
          label="Active Cases"
          value={stats?.total ?? '—'}
          tone="warning"
        />

        <StatCard
          icon={HeartPulse}
          label="Awaiting Assessment"
          value={stats?.awaitingAssessment ?? '—'}
          tone="primary"
        />

        <StatCard
          icon={Clock}
          label="Under Treatment"
          value={stats?.underTreatment ?? '—'}
          tone="primary"
        />

        <StatCard
          icon={AlertTriangle}
          label="Critical Cases"
          value={stats?.critical ?? '—'}
          tone="danger"
        />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <EmergencyCaseForm onCreated={reload} />
        </div>

        <div className="lg:col-span-3">
          <EmergencyCaseList
            cases={cases}
            clinical={false}
            loading={loading}
            onChanged={reload}
          />
        </div>
      </div>
    </div>
  );
}
