import { useEffect, useState } from 'react';
import { Star } from 'lucide-react';
import api from '../../services/api';
import { Avatar } from '../../components/Avatar';
import { StarRating } from '../../components/StarRating';
import { EmptyState, ErrorAlert, LoadingSpinner } from '../../components/Feedback';
import { formatDate, getErrorMessage } from '../../utils/formatters';

export const ReviewsPage = () => {
  const [tab, setTab] = useState('received');
  const [received, setReceived] = useState([]);
  const [given, setGiven] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/reviews/mine');
      setReceived(data.received || []);
      setGiven(data.given || []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading) return <LoadingSpinner label="Loading reviews..." />;
  if (error) return <ErrorAlert message={error} onRetry={load} />;

  const list = tab === 'received' ? received : given;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Ratings &amp; Reviews</h1>
          <p className="mt-1 text-sm text-slate-500">
            Feedback from completed barter exchanges builds trust across the community.
          </p>
        </div>

        <div className="flex rounded-xl border border-slate-200 bg-white p-1">
          <button
            type="button"
            onClick={() => setTab('received')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
              tab === 'received' ? 'bg-brand-600 text-white' : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            Received ({received.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('given')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
              tab === 'given' ? 'bg-brand-600 text-white' : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            Given ({given.length})
          </button>
        </div>
      </div>

      {list.length === 0 ? (
        <EmptyState
          icon={Star}
          title={tab === 'received' ? 'No reviews received yet' : 'You have not given any reviews yet'}
          description="Complete a trade and confirm it with both parties to unlock reviews."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {list.map((rev) => {
            const person = tab === 'received' ? rev.reviewer : rev.reviewee;
            return (
              <div key={rev._id} className="card p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Avatar src={person?.avatar?.url} name={person?.name} size="md" />
                    <div>
                      <p className="text-sm font-bold text-slate-900">{person?.name}</p>
                      <p className="text-xs text-slate-500">{formatDate(rev.createdAt)}</p>
                    </div>
                  </div>
                  <StarRating value={rev.rating} />
                </div>
                {rev.comment && (
                  <p className="mt-3 text-sm leading-relaxed text-slate-600">{rev.comment}</p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
