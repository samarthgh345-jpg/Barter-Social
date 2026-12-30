import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Edit3, Eye, Package, Plus, Trash2 } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { StatusBadge } from '../../components/StatusBadge';
import { EmptyState, ErrorAlert, LoadingSpinner } from '../../components/Feedback';
import { formatDate, getErrorMessage } from '../../utils/formatters';

export const MyListingsPage = () => {
  const toast = useToast();
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/listings/mine');
      setListings(data.listings || []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleDelete = async (id, title) => {
    if (!window.confirm(`Delete listing "${title}"?`)) return;
    try {
      await api.delete(`/listings/${id}`);
      setListings((prev) => prev.filter((l) => l._id !== id));
      toast.success('Listing deleted.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  if (loading) return <LoadingSpinner label="Loading your listings..." />;
  if (error) return <ErrorAlert message={error} onRetry={load} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">My Listings</h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage the products and services you are offering for barter.
          </p>
        </div>
        <Link to="/listings/new" className="btn-primary">
          <Plus className="h-4 w-4" /> Create Listing
        </Link>
      </div>

      {listings.length === 0 ? (
        <EmptyState
          icon={Package}
          title="You haven't posted any listings yet"
          description="List an item or skill you can offer and specify what you want in exchange."
          action={
            <Link to="/listings/new" className="btn-primary">
              Create Your First Listing
            </Link>
          }
        />
      ) : (
        <div className="grid gap-4">
          {listings.map((item) => (
            <div
              key={item._id}
              className="card flex flex-col gap-4 p-4 sm:flex-row sm:items-center"
            >
              <div className="h-24 w-full shrink-0 overflow-hidden rounded-xl bg-slate-100 sm:w-32">
                {item.images?.[0]?.url ? (
                  <img
                    src={item.images[0].url}
                    alt={item.title}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-slate-400">
                    <Package className="h-7 w-7" />
                  </div>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={item.status} />
                  <span className="text-xs font-medium text-brand-700">{item.category}</span>
                  <span className="text-xs text-slate-400">&middot; {formatDate(item.createdAt)}</span>
                </div>
                <Link
                  to={`/listings/${item._id}`}
                  className="mt-1 block truncate text-base font-bold text-slate-900 hover:text-brand-700"
                >
                  {item.title}
                </Link>
                <p className="mt-1 line-clamp-1 text-xs text-slate-600">
                  <strong>Wants:</strong> {item.wantedExchange}
                </p>
                <p className="mt-1 inline-flex items-center gap-1 text-xs text-slate-400">
                  <Eye className="h-3.5 w-3.5" /> {item.views} views
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <Link to={`/listings/${item._id}`} className="btn-secondary !px-3 !py-2 text-xs">
                  View
                </Link>
                <Link
                  to={`/listings/${item._id}/edit`}
                  className="btn-secondary !px-3 !py-2 text-xs"
                >
                  <Edit3 className="h-3.5 w-3.5" /> Edit
                </Link>
                <button
                  type="button"
                  onClick={() => handleDelete(item._id, item.title)}
                  className="rounded-xl border border-rose-200 bg-rose-50 p-2 text-rose-600 transition hover:bg-rose-100"
                  aria-label="Delete listing"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
