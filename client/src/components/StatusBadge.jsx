const STATUS_STYLES = {
  active: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  reserved: 'bg-amber-50 text-amber-700 ring-amber-200',
  traded: 'bg-sky-50 text-sky-700 ring-sky-200',
  removed: 'bg-slate-100 text-slate-600 ring-slate-200',
  pending: 'bg-amber-50 text-amber-700 ring-amber-200',
  accepted: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  rejected: 'bg-rose-50 text-rose-700 ring-rose-200',
  cancelled: 'bg-slate-100 text-slate-600 ring-slate-200',
  completed: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  in_progress: 'bg-sky-50 text-sky-700 ring-sky-200',
  open: 'bg-rose-50 text-rose-700 ring-rose-200',
  reviewed: 'bg-amber-50 text-amber-700 ring-amber-200',
  resolved: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  dismissed: 'bg-slate-100 text-slate-600 ring-slate-200',
};

const LABELS = {
  in_progress: 'In Progress',
  active: 'Active',
  reserved: 'Reserved',
  traded: 'Traded',
  removed: 'Removed',
  pending: 'Pending',
  accepted: 'Accepted',
  rejected: 'Rejected',
  cancelled: 'Cancelled',
  completed: 'Completed',
  open: 'Open',
  reviewed: 'Reviewed',
  resolved: 'Resolved',
  dismissed: 'Dismissed',
};

export const StatusBadge = ({ status }) => {
  const style = STATUS_STYLES[status] || 'bg-slate-100 text-slate-700 ring-slate-200';
  const label = LABELS[status] || status;
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${style}`}>
      {label}
    </span>
  );
};
