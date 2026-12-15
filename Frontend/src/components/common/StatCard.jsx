
const TONES = {
  primary: 'bg-blue-50 text-blue-600',
  success: 'bg-green-50 text-green-600',
  warning: 'bg-amber-100 text-amber-700',
  danger: 'bg-red-50 text-red-600',
  neutral: 'bg-slate-100 text-slate-600',
};

export default function StatCard({
  icon: Icon,
  label,
  value,
  tone = 'primary',
  hint,
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium text-slate-500">
          {label}
        </p>

        {Icon && (
          <span
            className={`flex h-8 w-8 items-center justify-center rounded-lg ${
              TONES[tone] || TONES.primary
            }`}
          >
            <Icon className="h-4 w-4" />
          </span>
        )}
      </div>

      <p className="mt-3 text-2xl font-extrabold leading-none text-slate-900">
        {value}
      </p>

      {hint && (
        <p className="mt-1.5 text-xs text-slate-500">
          {hint}
        </p>
      )}
    </div>
  );
}
