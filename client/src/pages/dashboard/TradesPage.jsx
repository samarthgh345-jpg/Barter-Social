import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeftRight, CheckCircle2, Clock } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { StatusBadge } from '../../components/StatusBadge';
import { EmptyState, ErrorAlert, LoadingSpinner } from '../../components/Feedback';
import { formatDate, getErrorMessage } from '../../utils/formatters';

export const TradesPage = () => {
  const { user } = useAuth();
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
      const { data } = await api.get(`/trades${q}`);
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
        <h1 className="text-2xl font-extrabold text-slate-900">Trades &amp; History</h1>
        <p className="mt-1 text-sm text-slate-500">
          Coordinate accepted swaps, confirm completion with both parties, and review your history.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {['all', 'in_progress', 'completed', 'cancelled'].map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setSearchParams(s === 'all' ? {} : { status: s })}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize transition ${
              statusFilter === s
                ? 'bg-slate-900 text-white'
                : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'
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
      ) : trades.length === 0 ? (
        <EmptyState
          icon={ArrowLeftRight}
          title="No trades found"
          description="Accepted barter requests automatically create trade records here."
          action={
            <Link to="/requests/incoming" className="btn-primary">
              View Barter Requests
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {trades.map((trade) => {
            const isInitiator = trade.initiator?._id === user?._id;
            const partner = isInitiator ? trade.responder : trade.initiator;
            const myConfirmed = isInitiator
              ? trade.confirmations?.initiatorConfirmed
              : trade.confirmations?.responderConfirmed;
            const partnerConfirmed = isInitiator
              ? trade.confirmations?.responderConfirmed
              : trade.confirmations?.initiatorConfirmed;

            return (
              <Link
                key={trade._id}
                to={`/trades/${trade._id}`}
                className="card block p-5 transition hover:border-brand-300 hover:shadow-soft"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <StatusBadge status={trade.status} />
                    <span className="text-xs text-slate-500">
                      with <strong className="text-slate-800">{partner?.name}</strong>
                    </span>
                  </div>
                  <span className="text-xs text-slate-400">
                    {trade.completedAt
                      ? `Completed ${formatDate(trade.completedAt)}`
                      : `Started ${formatDate(trade.createdAt)}`}
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2 text-base font-bold text-slate-900">
                  <span>{trade.initiatorListing?.title}</span>
                  <ArrowLeftRight className="h-4 w-4 text-brand-600" />
                  <span>{trade.responderListing?.title}</span>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1">
                    {myConfirmed ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Clock className="h-3.5 w-3.5 text-amber-500" />
                    )}
                    You: {myConfirmed ? 'Confirmed' : 'Pending'}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    {partnerConfirmed ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Clock className="h-3.5 w-3.5 text-amber-500" />
                    )}
                    {partner?.name}: {partnerConfirmed ? 'Confirmed' : 'Pending'}
                  </span>
                  {trade.status === 'completed' && !trade.hasReviewed && (
                    <span className="rounded-full bg-amber-50 px-2.5 py-0.5 font-semibold text-amber-700">
                      Leave a review &rarr;
                    </span>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
};
