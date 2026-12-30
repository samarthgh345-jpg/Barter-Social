import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  CheckCircle2,
  Heart,
  Package,
  Plus,
  Star,
} from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { StatusBadge } from '../../components/StatusBadge';
import { ErrorAlert, LoadingSpinner } from '../../components/Feedback';
import { formatDate, getErrorMessage } from '../../utils/formatters';

export const DashboardOverviewPage = () => {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/users/me/dashboard');
      setData(res.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading) return <LoadingSpinner label="Loading your dashboard..." />;
  if (error) return <ErrorAlert message={error} onRetry={load} />;

  const stats = data?.stats || {};
  const statCards = [
    { label: 'Active Listings', value: stats.activeListings || 0, icon: Package, to: '/dashboard/listings', color: 'text-brand-600 bg-brand-50' },
    { label: 'Incoming Requests', value: stats.incomingPending || 0, icon: ArrowDownLeft, to: '/requests/incoming', color: 'text-amber-600 bg-amber-50' },
    { label: 'Outgoing Requests', value: stats.outgoingPending || 0, icon: ArrowUpRight, to: '/requests/outgoing', color: 'text-sky-600 bg-sky-50' },
    { label: 'Active Trades', value: stats.activeTrades || 0, icon: ArrowLeftRight, to: '/trades', color: 'text-indigo-600 bg-indigo-50' },
    { label: 'Completed Trades', value: stats.completedTrades || 0, icon: CheckCircle2, to: '/trades?status=completed', color: 'text-emerald-600 bg-emerald-50' },
    { label: 'Saved Favourites', value: stats.favouritesCount || 0, icon: Heart, to: '/favourites', color: 'text-rose-600 bg-rose-50' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Welcome back, {user?.name?.split(' ')[0]}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Track your listings, barter requests, active swaps, and reviews.
          </p>
        </div>
        <Link to="/listings/new" className="btn-primary">
          <Plus className="h-4 w-4" /> Create New Listing
        </Link>
      </div>

      {/* Stat cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {statCards.map(({ label, value, icon: Icon, to, color }) => (
          <Link
            key={label}
            to={to}
            className="card flex items-center gap-4 p-5 transition hover:border-brand-300 hover:shadow-soft"
          >
            <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${color}`}>
              <Icon className="h-6 w-6" />
            </div>
            <div>
              <p className="text-2xl font-extrabold text-slate-900">{value}</p>
              <p className="text-xs font-medium text-slate-500">{label}</p>
            </div>
          </Link>
        ))}
      </div>

      {/* Rating summary */}
      <div className="card flex flex-wrap items-center justify-between gap-4 p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-500">
            <Star className="h-5 w-5 fill-amber-400" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900">
              Trader Rating: {stats.ratingAverage > 0 ? `${stats.ratingAverage.toFixed(1)} / 5.0` : 'No ratings yet'}
            </p>
            <p className="text-xs text-slate-500">
              Based on {stats.ratingCount || 0} verified post-trade {stats.ratingCount === 1 ? 'review' : 'reviews'}
            </p>
          </div>
        </div>
        <Link to="/reviews" className="btn-secondary !py-2 text-xs">
          View Reviews
        </Link>
      </div>

      {/* Recent Requests & Trades */}
      <div className="grid gap-6 xl:grid-cols-2">
        <div className="card p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Recent Barter Requests</h2>
            <Link to="/requests/incoming" className="text-xs font-semibold text-brand-600 hover:text-brand-700">
              View all &rarr;
            </Link>
          </div>
          <div className="mt-4 space-y-3">
            {data?.recentRequests?.length ? (
              data.recentRequests.map((req) => {
                const isIncoming = req.receiver?._id === user?._id;
                return (
                  <Link
                    key={req._id}
                    to={isIncoming ? '/requests/incoming' : '/requests/outgoing'}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3 transition hover:border-brand-200"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {req.offeredListing?.title} &rarr; {req.requestedListing?.title}
                      </p>
                      <p className="text-xs text-slate-500">
                        {isIncoming ? `From ${req.sender?.name}` : `To ${req.receiver?.name}`} &middot;{' '}
                        {formatDate(req.createdAt)}
                      </p>
                    </div>
                    <StatusBadge status={req.status} />
                  </Link>
                );
              })
            ) : (
              <p className="py-6 text-center text-sm text-slate-500">No barter requests yet.</p>
            )}
          </div>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Recent Trades</h2>
            <Link to="/trades" className="text-xs font-semibold text-brand-600 hover:text-brand-700">
              View all &rarr;
            </Link>
          </div>
          <div className="mt-4 space-y-3">
            {data?.recentTrades?.length ? (
              data.recentTrades.map((trade) => (
                <Link
                  key={trade._id}
                  to={`/trades/${trade._id}`}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3 transition hover:border-brand-200"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {trade.initiatorListing?.title} ⇄ {trade.responderListing?.title}
                    </p>
                    <p className="text-xs text-slate-500">
                      Updated {formatDate(trade.updatedAt)}
                    </p>
                  </div>
                  <StatusBadge status={trade.status} />
                </Link>
              ))
            ) : (
              <p className="py-6 text-center text-sm text-slate-500">No active or completed trades yet.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
