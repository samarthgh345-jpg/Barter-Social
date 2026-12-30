import { useEffect, useState } from 'react';
import { Eye, EyeOff, Star } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { StarRating } from '../../components/StarRating';
import { EmptyState, ErrorAlert, LoadingSpinner } from '../../components/Feedback';
import { formatDate, getErrorMessage } from '../../utils/formatters';

export const AdminReviewsPage = () => {
  const toast = useToast();
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/admin/reviews');
      setReviews(data.reviews || []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const toggleHide = async (rev) => {
    try {
      const { data } = await api.patch(`/admin/reviews/${rev._id}`, {
        isHidden: !rev.isHidden,
      });
      toast.success(data.message);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  if (loading) return <LoadingSpinner label="Loading reviews..." />;
  if (error) return <ErrorAlert message={error} onRetry={load} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Review Moderation</h1>
        <p className="mt-1 text-sm text-slate-500">Hide or restore reviews; user ratings recalculate automatically.</p>
      </div>

      {reviews.length === 0 ? (
        <EmptyState
          icon={Star}
          title="No reviews yet"
          description="Post-trade reviews will appear here for moderation."
        />
      ) : (
        <div className="space-y-3">
          {reviews.map((rev) => (
            <div key={rev._id} className="card flex flex-wrap items-start justify-between gap-4 p-5">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <StarRating value={rev.rating} />
                  <span className="text-xs text-slate-500">
                    <strong>{rev.reviewer?.name}</strong> &rarr; <strong>{rev.reviewee?.name}</strong>
                  </span>
                  <span className="text-xs text-slate-400">&middot; {formatDate(rev.createdAt)}</span>
                  {rev.isHidden && (
                    <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700">
                      Hidden
                    </span>
                  )}
                </div>
                {rev.comment && <p className="mt-2 text-sm text-slate-700">{rev.comment}</p>}
              </div>

              <button
                type="button"
                onClick={() => toggleHide(rev)}
                className="btn-secondary !py-1.5 text-xs"
              >
                {rev.isHidden ? (
                  <>
                    <Eye className="h-3.5 w-3.5" /> Restore
                  </>
                ) : (
                  <>
                    <EyeOff className="h-3.5 w-3.5" /> Hide
                  </>
                )}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
