import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../../services/api';
import { StatusBadge } from '../../components/StatusBadge';
import { ErrorAlert, LoadingSpinner } from '../../components/Feedback';
import { formatDateTime, getErrorMessage } from '../../utils/formatters';

export const AdminTradesPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const statusFilter = searchParams.get('status') || 'all';
  const [trades, setTrades] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const q = statusFilter !== 'all' ? `?status=${statusFilter}` : '';
      const { data } = await api.get(`/admin/trades${q}`);
      setTrades(data.trades || []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Trade Monitoring</h1>
        <p className="mt-1 text-sm text-slate-500">Monitor ongoing, completed, and cancelled exchanges across the platform.</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {['all', 'in_progress', 'completed', 'cancelled'].map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setSearchParams(s === 'all' ? {} : { status: s })}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize transition ${
              statusFilter === s ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'
            }`}
          >
            {s.replace('_', ' ')}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSpinner label="Loading trades..." />
      ) : error ? (
        <ErrorAlert message={error} onRetry={load} />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Exchange Pair</th>
                <th className="px-4 py-3">Participants</th>
                <th className="px-4 py-3">Confirmations</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Updated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {trades.map((t) => (
                <tr key={t._id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-semibold text-slate-900">
                    {t.initiatorListing?.title} ⇄ {t.responderListing?.title}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    {t.initiator?.name} &amp; {t.responder?.name}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    Initiator: {t.confirmations?.initiatorConfirmed ? 'Yes' : 'No'} · Responder:{' '}
                    {t.confirmations?.responderConfirmed ? 'Yes' : 'No'}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={t.status} />
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500">{formatDateTime(t.updatedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
