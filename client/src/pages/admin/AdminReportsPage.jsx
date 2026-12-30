import { useEffect, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { StatusBadge } from '../../components/StatusBadge';
import { EmptyState, ErrorAlert, LoadingSpinner } from '../../components/Feedback';
import { formatDateTime, getErrorMessage } from '../../utils/formatters';

export const AdminReportsPage = () => {
  const toast = useToast();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/admin/reports');
      setReports(data.reports || []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const updateReport = async (id, status) => {
    const adminNote = window.prompt(`Add an optional note for marking this report "${status}":`, '');
    if (adminNote === null) return;
    try {
      await api.patch(`/admin/reports/${id}`, { status, adminNote });
      toast.success(`Report marked as ${status}.`);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  if (loading) return <LoadingSpinner label="Loading reports..." />;
  if (error) return <ErrorAlert message={error} onRetry={load} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">User Reports</h1>
        <p className="mt-1 text-sm text-slate-500">Investigate and resolve reports submitted by community members.</p>
      </div>

      {reports.length === 0 ? (
        <EmptyState
          icon={AlertTriangle}
          title="No reports submitted"
          description="When users flag listings, accounts, or reviews, they will appear here."
        />
      ) : (
        <div className="space-y-4">
          {reports.map((r) => (
            <div key={r._id} className="card p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <StatusBadge status={r.status} />
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold uppercase text-slate-700">
                    {r.targetType}
                  </span>
                  <span className="text-xs font-semibold text-rose-700">
                    {r.reason.replace(/_/g, ' ')}
                  </span>
                </div>
                <span className="text-xs text-slate-400">{formatDateTime(r.createdAt)}</span>
              </div>

              <p className="mt-2 text-sm text-slate-700">
                <strong>Reported by:</strong> {r.reporter?.name} ({r.reporter?.email})
              </p>
              {r.targetListing && (
                <p className="text-sm text-slate-700">
                  <strong>Listing:</strong> {r.targetListing.title}
                </p>
              )}
              {r.targetUser && (
                <p className="text-sm text-slate-700">
                  <strong>User:</strong> {r.targetUser.name} ({r.targetUser.email})
                </p>
              )}
              {r.details && (
                <p className="mt-2 rounded-xl bg-slate-50 px-3.5 py-2 text-sm text-slate-600">
                  {r.details}
                </p>
              )}

              {r.status === 'open' || r.status === 'reviewed' ? (
                <div className="mt-4 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => updateReport(r._id, 'dismissed')}
                    className="btn-secondary !py-1.5 text-xs"
                  >
                    Dismiss
                  </button>
                  <button
                    type="button"
                    onClick={() => updateReport(r._id, 'resolved')}
                    className="btn-primary !py-1.5 text-xs"
                  >
                    Mark Resolved
                  </button>
                </div>
              ) : (
                r.adminNote && (
                  <p className="mt-3 text-xs text-slate-500">
                    <strong>Resolution note:</strong> {r.adminNote}
                  </p>
                )
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
