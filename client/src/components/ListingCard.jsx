import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeftRight, Heart, MapPin, Package, Wrench } from 'lucide-react';
import { useState } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { conditionLabel, getErrorMessage } from '../utils/formatters';
import { StarRating } from './StarRating';
import { Avatar } from './Avatar';

export const ListingCard = ({ listing, onFavouriteToggle }) => {
  const { isAuthenticated } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [favourited, setFavourited] = useState(Boolean(listing.isFavourited));
  const [toggling, setToggling] = useState(false);

  const imageUrl = listing.images?.[0]?.url;
  const isService = listing.type === 'service';

  const handleFavourite = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated) {
      toast.info('Please log in to save favourites.');
      navigate('/login');
      return;
    }
    if (toggling) return;
    setToggling(true);
    try {
      const { data } = await api.post(`/favourites/${listing._id}`);
      setFavourited(data.isFavourited);
      toast.success(data.message);
      onFavouriteToggle?.(listing._id, data.isFavourited);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setToggling(false);
    }
  };

  return (
    <Link
      to={`/listings/${listing._id}`}
      className="card group flex h-full flex-col overflow-hidden transition duration-200 hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-soft"
    >
      {/* Image area */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={listing.title}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-brand-50 to-slate-100 text-brand-700/60">
            {isService ? <Wrench className="h-10 w-10" /> : <Package className="h-10 w-10" />}
            <span className="mt-2 text-xs font-medium">{listing.category}</span>
          </div>
        )}

        {/* Top badges */}
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold shadow-sm backdrop-blur ${
              isService ? 'bg-indigo-600/90 text-white' : 'bg-white/95 text-slate-800'
            }`}
          >
            {isService ? <Wrench className="h-3 w-3" /> : <Package className="h-3 w-3" />}
            {isService ? 'Service' : 'Product'}
          </span>
          {!isService && listing.condition && (
            <span className="rounded-full bg-slate-900/75 px-2 py-1 text-[11px] font-medium text-white backdrop-blur">
              {conditionLabel(listing.condition)}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={handleFavourite}
          aria-label={favourited ? 'Remove from favourites' : 'Save to favourites'}
          className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/95 text-slate-600 shadow-sm transition hover:scale-105 hover:text-rose-500"
        >
          <Heart className={`h-4 w-4 ${favourited ? 'fill-rose-500 text-rose-500' : ''}`} />
        </button>
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
          <span className="truncate font-medium text-brand-700">{listing.category}</span>
          {listing.location && (
            <span className="inline-flex shrink-0 items-center gap-1 truncate">
              <MapPin className="h-3 w-3" />
              {listing.location}
            </span>
          )}
        </div>

        <h3 className="mt-1.5 line-clamp-1 text-base font-bold text-slate-900 group-hover:text-brand-700">
          {listing.title}
        </h3>

        {/* Barter exchange highlight */}
        <div className="mt-3 flex-1 rounded-xl border border-emerald-100 bg-emerald-50/60 p-2.5">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-emerald-800">
            <ArrowLeftRight className="h-3.5 w-3.5 text-brand-600" />
            Wants in exchange
          </div>
          <p className="mt-1 line-clamp-2 text-xs font-medium text-slate-700">
            {listing.wantedExchange}
          </p>
        </div>

        {/* Owner row */}
        {listing.owner && typeof listing.owner === 'object' && (
          <div className="mt-3.5 flex items-center justify-between border-t border-slate-100 pt-3">
            <div className="flex items-center gap-2 min-w-0">
              <Avatar src={listing.owner.avatar?.url} name={listing.owner.name} size="sm" />
              <span className="truncate text-xs font-medium text-slate-700">
                {listing.owner.name}
              </span>
            </div>
            <StarRating value={listing.owner.ratingAverage} count={listing.owner.ratingCount} />
          </div>
        )}
      </div>
    </Link>
  );
};
