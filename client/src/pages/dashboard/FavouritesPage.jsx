import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import api from '../../services/api';
import { ListingCard } from '../../components/ListingCard';
import { EmptyState, ErrorAlert, LoadingSpinner } from '../../components/Feedback';
import { getErrorMessage } from '../../utils/formatters';

export const FavouritesPage = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/favourites');
      setItems(data.favourites || []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleToggle = (listingId, isFavourited) => {
    if (!isFavourited) {
      setItems((prev) => prev.filter((f) => f.listing._id !== listingId));
    }
  };

  if (loading) return <LoadingSpinner label="Loading your favourites..." />;
  if (error) return <ErrorAlert message={error} onRetry={load} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Saved Favourites</h1>
        <p className="mt-1 text-sm text-slate-500">
          Listings you bookmarked for potential future swaps.
        </p>
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={Heart}
          title="No favourites saved yet"
          description="Tap the heart icon on any listing to save it here."
          action={
            <Link to="/explore" className="btn-primary">
              Explore Listings
            </Link>
          }
        />
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((fav) => (
            <ListingCard
              key={fav._id}
              listing={fav.listing}
              onFavouriteToggle={handleToggle}
            />
          ))}
        </div>
      )}
    </div>
  );
};
