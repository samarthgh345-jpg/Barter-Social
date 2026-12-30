import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeftRight, Calendar, Edit3, MapPin, Package, Star } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Avatar } from '../components/Avatar';
import { StarRating } from '../components/StarRating';
import { ListingCard } from '../components/ListingCard';
import { EmptyState, ErrorAlert, LoadingSpinner } from '../components/Feedback';
import { formatDate, getErrorMessage } from '../utils/formatters';

export const ProfilePage = () => {
  const { id } = useParams();
  const { user: currentUser } = useAuth();
  const [profile, setProfile] = useState(null);
  const [listings, setListings] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadProfile = async () => {
      setLoading(true);
      setError('');
      try {
        const [profileRes, reviewsRes] = await Promise.all([
          api.get(`/users/${id}`),
          api.get(`/reviews/user/${id}`),
        ]);
        setProfile(profileRes.data.user);
        setListings(profileRes.data.listings || []);
        setReviews(reviewsRes.data.reviews || []);
      } catch (err) {
        setError(getErrorMessage(err, 'Profile not found.'));
      } finally {
        setLoading(false);
      }
    };
    loadProfile();
  }, [id]);

  if (loading) return <LoadingSpinner fullScreen label="Loading profile..." />;
  if (error || !profile) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <ErrorAlert message={error || 'Profile not found.'} />
      </div>
    );
  }

  const isSelf = currentUser?._id === profile._id;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header card */}
      <div className="card flex flex-col gap-6 p-6 sm:flex-row sm:items-start sm:p-8">
        <Avatar src={profile.avatar?.url} name={profile.name} size="xl" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900">{profile.name}</h1>
              <div className="mt-1.5 flex flex-wrap items-center gap-4 text-sm text-slate-500">
                <StarRating value={profile.ratingAverage} count={profile.ratingCount} size="md" />
                <span className="inline-flex items-center gap-1">
                  <ArrowLeftRight className="h-4 w-4 text-brand-600" />
                  {profile.completedTradesCount || 0} completed trades
                </span>
                {profile.location && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-4 w-4" />
                    {profile.location}
                  </span>
                )}
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-4 w-4" />
                  Joined {formatDate(profile.createdAt)}
                </span>
              </div>
            </div>

            {isSelf && (
              <Link to="/profile/edit" className="btn-secondary">
                <Edit3 className="h-4 w-4" /> Edit Profile
              </Link>
            )}
          </div>

          {profile.bio && (
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-slate-600">{profile.bio}</p>
          )}

          {profile.skills?.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {profile.skills.map((skill) => (
                <span
                  key={skill}
                  className="rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700"
                >
                  {skill}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Listings */}
      <section className="mt-10">
        <h2 className="text-xl font-bold text-slate-900">Active Listings ({listings.length})</h2>
        {listings.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              icon={Package}
              title="No active listings"
              description={isSelf ? 'Post an item or service to start trading.' : 'This user has no active listings right now.'}
            />
          </div>
        ) : (
          <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {listings.map((item) => (
              <ListingCard key={item._id} listing={{ ...item, owner: profile }} />
            ))}
          </div>
        )}
      </section>

      {/* Reviews */}
      <section className="mt-12">
        <h2 className="text-xl font-bold text-slate-900">Reviews ({reviews.length})</h2>
        {reviews.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              icon={Star}
              title="No reviews yet"
              description="Reviews appear here after completed barter trades."
            />
          </div>
        ) : (
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {reviews.map((rev) => (
              <div key={rev._id} className="card p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Avatar src={rev.reviewer?.avatar?.url} name={rev.reviewer?.name} size="md" />
                    <div>
                      <p className="text-sm font-bold text-slate-900">{rev.reviewer?.name}</p>
                      <p className="text-xs text-slate-500">{formatDate(rev.createdAt)}</p>
                    </div>
                  </div>
                  <StarRating value={rev.rating} size="sm" />
                </div>
                {rev.comment && (
                  <p className="mt-3 text-sm leading-relaxed text-slate-600">{rev.comment}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
