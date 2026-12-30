import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeftRight,
  CheckCircle2,
  Package,
  Star,
  Users,
} from 'lucide-react';
import api from '../../services/api';
import { StatusBadge } from '../../components/StatusBadge';
import { ErrorAlert, LoadingSpinner } from '../../components/Feedback';
import { formatDate, getErrorMessage } from '../../utils/formatters';

export const AdminDashboardPage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/admin/stats');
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

  if (loading) return <LoadingSpinner label="Loading platform statistics..." />;
  if (error) return <ErrorAlert message={error} onRetry={load} />;

  const stats = data?.stats || {};
  const cards = [
    { label: 'Total Users', value: stats.totalUsers || 0, sub: `${stats.suspendedUsers || 0} suspended`, icon: Users, to: '/admin/users', color: 'bg-sky-50 text-sky-600' },
    { label: 'Active Listings', value: stats.activeListings || 0, sub: `${stats.flaggedListings || 0} flagged`, icon: Package, to: '/admin/listings', color: 'bg-emerald-50 text-emerald-600' },
    { label: 'Pending Requests', value: stats.pendingRequests || 0, sub: `${stats.inProgressTrades || 0} trades in progress`, icon: ArrowLeftRight, to: '/admin/trades', color: 'bg-amber-50 text-amber-600' },
    { label: 'Completed Trades', value: stats.completedTrades || 0, sub: 'Confirmed by both parties', icon: CheckCircle2, to: '/admin/trades?status=completed', color: 'bg-brand-50 text-brand-600' },
    { label: 'Open Reports', value: stats.openReports || 0, sub: 'Needs moderation review', icon: AlertTriangle, to: '/admin/reports', color: 'bg-rose-50 text-rose-600' },
    { label: 'Total Reviews', value: stats.totalReviews || 0, sub: 'Community feedback', icon: Star, to: '/admin/reviews', color: 'bg-indigo-50 text-indigo-600' },
  ];

  const maxCatCount = Math.max(1, ...(data?.categoryBreakdown || []).map((c) => c.count));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Admin Dashboard &amp; Statistics</h1>
        <p className="mt-1 text-sm text-slate-500">
          Real-time metrics fetched directly from the MongoDB database.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map(({ label, value, sub, icon: Icon, to, color }) => (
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
              <p className="text-sm font-semibold text-slate-700">{label}</p>
              <p className="text-xs text-slate-500">{sub}</p>
            </div>
          </Link>
        ))}
      </div>

      {/* Category Breakdown */}
      {data?.categoryBreakdown?.length > 0 && (
        <div className="card p-6">
          <h2 className="text-base font-bold text-slate-900">Listings by Category</h2>
          <div className="mt-4 space-y-3">
            {data.categoryBreakdown.map(({ category, count }) => (
              <div key={category} className="space-y-1">
                <div className="flex justify-between text-xs font-medium text-slate-700">
                  <span>{category}</span>
                  <span>{count}</span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-brand-600"
                    style={{ width: `${(count / maxCatCount) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent Activity */}
      <div className="grid gap-6 xl:grid-cols-2">
        <div className="card p-5">
          <h2 className="text-base font-bold text-slate-900">Newest Users</h2>
          <div className="mt-4 divide-y divide-slate-100">
            {data?.recentUsers?.map((u) => (
              <div key={u._id} className="flex items-center justify-between py-2.5 text-sm">
                <div>
                  <p className="font-semibold text-slate-900">{u.name}</p>
                  <p className="text-xs text-slate-500">{u.email}</p>
                </div>
                <span className="text-xs text-slate-400">{formatDate(u.createdAt)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card p-5">
          <h2 className="text-base font-bold text-slate-900">Recent Trades</h2>
          <div className="mt-4 divide-y divide-slate-100">
            {data?.recentTrades?.length ? (
              data.recentTrades.map((t) => (
                <div key={t._id} className="flex items-center justify-between gap-2 py-2.5 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-900">
                      {t.initiatorListing?.title} ⇄ {t.responderListing?.title}
                    </p>
                    <p className="text-xs text-slate-500">
                      {t.initiator?.name} &amp; {t.responder?.name}
                    </p>
                  </div>
                  <StatusBadge status={t.status} />
                </div>
              ))
            ) : (
              <p className="py-6 text-center text-sm text-slate-400">No trades yet.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
