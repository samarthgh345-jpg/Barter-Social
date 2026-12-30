import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Flag, Search, Trash2 } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { StatusBadge } from '../../components/StatusBadge';
import { ErrorAlert, LoadingSpinner } from '../../components/Feedback';
import { formatDate, getErrorMessage } from '../../utils/formatters';

export const AdminListingsPage = () => {
  const toast = useToast();
  const [listings, setListings] = useState([]);
  const [q, setQ] = useState('');
  const [flaggedOnly, setFlaggedOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set('q', q.trim());
      if (flaggedOnly) params.set('flagged', 'true');
      const { data } = await api.get(`/admin/listings?${params.toString()}`);
      setListings(data.listings || []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [q, flaggedOnly]);

  useEffect(() => {
    load();
  }, [load]);

  const handleModerate = async (id, payload, msg) => {
    try {
      await api.patch(`/admin/listings/${id}`, payload);
      toast.success(msg);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Listing Moderation</h1>
        <p className="mt-1 text-sm text-slate-500">Review flagged listings, clear false flags, or remove violations.</p>
      </div>

      <div className="card flex flex-wrap items-center gap-3 p-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search listings..."
            className="input-field !pl-9"
          />
        </div>
        <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
          <input
            type="checkbox"
            checked={flaggedOnly}
            onChange={(e) => setFlaggedOnly(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
          />
          Flagged only
        </label>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading listings..." />
      ) : error ? (
        <ErrorAlert message={error} onRetry={load} />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Listing</th>
                <th className="px-4 py-3">Owner</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Created</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {listings.map((item) => (
                <tr key={item._id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <Link to={`/listings/${item._id}`} className="font-semibold text-slate-900 hover:text-brand-600">
                      {item.title}
                    </Link>
                    <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500">
                      <span>{item.category}</span>
                      {item.isFlagged && (
                        <span className="inline-flex items-center gap-0.5 font-semibold text-rose-600">
                          <Flag className="h-3 w-3" /> Flagged
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-800">{item.owner?.name}</p>
                    <p className="text-xs text-slate-500">{item.owner?.email}</p>
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={item.status} />
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500">{formatDate(item.createdAt)}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex gap-2">
                      {item.isFlagged && (
                        <button
                          type="button"
                          onClick={() => handleModerate(item._id, { isFlagged: false }, 'Flag cleared.')}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                        >
                          <Check className="h-3.5 w-3.5" /> Clear Flag
                        </button>
                      )}
                      {item.status !== 'removed' ? (
                        <button
                          type="button"
                          onClick={() => {
                            const note = window.prompt('Moderation note (optional):', 'Removed for policy violation');
                            if (note === null) return;
                            handleModerate(item._id, { status: 'removed', moderationNote: note }, 'Listing removed.');
                          }}
                          className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Remove
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleModerate(item._id, { status: 'active', isFlagged: false }, 'Listing restored.')}
                          className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                        >
                          Restore
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
