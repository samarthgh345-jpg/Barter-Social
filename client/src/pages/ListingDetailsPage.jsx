import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowLeftRight,
  Calendar,
  Edit3,
  Eye,
  Flag,
  Heart,
  Loader2,
  MapPin,
  Package,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Avatar } from '../components/Avatar';
import { StarRating } from '../components/StarRating';
import { StatusBadge } from '../components/StatusBadge';
import { ListingCard } from '../components/ListingCard';
import { ErrorAlert, LoadingSpinner } from '../components/Feedback';
import { REPORT_REASONS } from '../utils/constants';
import { conditionLabel, formatDate, getErrorMessage } from '../utils/formatters';

export const ListingDetailsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated, isAdmin } = useAuth();
  const toast = useToast();

  const [listing, setListing] = useState(null);
  const [related, setRelated] = useState([]);
  const [activeImage, setActiveImage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Barter request modal state
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [myListings, setMyListings] = useState([]);
  const [selectedOfferId, setSelectedOfferId] = useState('');
  const [requestMessage, setRequestMessage] = useState('');
  const [sendingRequest, setSendingRequest] = useState(false);

  // Report modal state
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState('misleading_listing');
  const [reportDetails, setReportDetails] = useState('');
  const [sendingReport, setSendingReport] = useState(false);

  const loadListing = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get(`/listings/${id}`);
      setListing(data.listing);
      setRelated(data.related || []);
      setActiveImage(0);
    } catch (err) {
      setError(getErrorMessage(err, 'Listing not found.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadListing();
  }, [loadListing]);

  const isOwner = user && listing && user._id === listing.owner?._id;

  const handleToggleFavourite = async () => {
    if (!isAuthenticated) {
      toast.info('Please log in to save favourites.');
      navigate('/login');
      return;
    }
    try {
      const { data } = await api.post(`/favourites/${listing._id}`);
      setListing((prev) => ({ ...prev, isFavourited: data.isFavourited }));
      toast.success(data.message);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const openRequestModal = async () => {
    if (!isAuthenticated) {
      toast.info('Please log in to send a barter request.');
      navigate('/login');
      return;
    }
    setShowRequestModal(true);
    try {
      const { data } = await api.get('/listings/mine?status=active');
      const eligible = (data.listings || []).filter((l) => l._id !== listing._id);
      setMyListings(eligible);
      if (eligible.length > 0 && !selectedOfferId) {
        setSelectedOfferId(eligible[0]._id);
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleSendRequest = async (e) => {
    e.preventDefault();
    if (!selectedOfferId) {
      toast.error('Please select one of your active listings to offer.');
      return;
    }
    setSendingRequest(true);
    try {
      await api.post('/requests', {
        requestedListingId: listing._id,
        offeredListingId: selectedOfferId,
        message: requestMessage,
      });
      toast.success('Barter request sent! The owner will be notified.');
      setShowRequestModal(false);
      setRequestMessage('');
      navigate('/requests/outgoing');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSendingRequest(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this listing?')) return;
    try {
      await api.delete(`/listings/${listing._id}`);
      toast.success('Listing deleted.');
      navigate('/dashboard/listings');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleReportSubmit = async (e) => {
    e.preventDefault();
    setSendingReport(true);
    try {
      await api.post('/reports', {
        targetType: 'listing',
        targetId: listing._id,
        reason: reportReason,
        details: reportDetails,
      });
      toast.success('Report submitted. Thank you for helping keep Barter Social safe.');
      setShowReportModal(false);
      setReportDetails('');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSendingReport(false);
    }
  };

  if (loading) return <LoadingSpinner fullScreen label="Loading listing details..." />;
  if (error || !listing) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <ErrorAlert message={error || 'Listing not found.'} onRetry={loadListing} />
      </div>
    );
  }

  const isService = listing.type === 'service';
  const currentImg = listing.images?.[activeImage]?.url;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back
      </button>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Gallery */}
        <div className="lg:col-span-7">
          <div className="card overflow-hidden">
            <div className="aspect-[4/3] w-full bg-slate-100">
              {currentImg ? (
                <img
                  src={currentImg}
                  alt={listing.title}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-brand-50 to-slate-100 text-brand-700/60">
                  {isService ? <Wrench className="h-16 w-16" /> : <Package className="h-16 w-16" />}
                  <span className="mt-2 text-sm font-medium">{listing.category}</span>
                </div>
              )}
            </div>

            {listing.images?.length > 1 && (
              <div className="flex gap-2 overflow-x-auto p-3">
                {listing.images.map((img, idx) => (
                  <button
                    key={img.publicId || img.url}
                    type="button"
                    onClick={() => setActiveImage(idx)}
                    className={`h-16 w-20 shrink-0 overflow-hidden rounded-lg border-2 transition ${
                      idx === activeImage ? 'border-brand-600' : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img src={img.url} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="card mt-6 p-6">
            <h2 className="text-lg font-bold text-slate-900">About this {isService ? 'service' : 'item'}</h2>
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-600">
              {listing.description}
            </p>
          </div>
        </div>

        {/* Details & Exchange Actions */}
        <div className="space-y-6 lg:col-span-5">
          <div className="card p-6">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={listing.status} />
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                {listing.category}
              </span>
              <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                {isService ? 'Service' : conditionLabel(listing.condition)}
              </span>
            </div>

            <h1 className="mt-3 text-2xl font-extrabold text-slate-900">{listing.title}</h1>

            <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" /> {listing.location}
              </span>
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" /> Listed {formatDate(listing.createdAt)}
              </span>
              <span className="inline-flex items-center gap-1">
                <Eye className="h-3.5 w-3.5" /> {listing.views} views
              </span>
            </div>

            {/* Barter swap details */}
            <div className="mt-5 space-y-3">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Offering
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-900">{listing.offering}</p>
              </div>
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5">
                <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-800">
                  <ArrowLeftRight className="h-3.5 w-3.5" />
                  Wants in Exchange
                </p>
                <p className="mt-1 text-sm font-semibold text-emerald-950">
                  {listing.wantedExchange}
                </p>
                {listing.wantedCategories?.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {listing.wantedCategories.map((cat) => (
                      <span
                        key={cat}
                        className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-medium text-emerald-800 ring-1 ring-emerald-200"
                      >
                        {cat}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Action buttons */}
            <div className="mt-6 space-y-2.5">
              {isOwner ? (
                <div className="flex gap-2.5">
                  <Link to={`/listings/${listing._id}/edit`} className="btn-primary flex-1">
                    <Edit3 className="h-4 w-4" /> Edit Listing
                  </Link>
                  <button type="button" onClick={handleDelete} className="btn-danger">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={listing.status !== 'active'}
                    onClick={openRequestModal}
                    className="btn-primary w-full !py-3"
                  >
                    <ArrowLeftRight className="h-4 w-4" />
                    {listing.status === 'active' ? 'Propose Barter Swap' : 'Not Available for Swap'}
                  </button>

                  <div className="flex gap-2.5">
                    <button
                      type="button"
                      onClick={handleToggleFavourite}
                      className="btn-secondary flex-1"
                    >
                      <Heart
                        className={`h-4 w-4 ${listing.isFavourited ? 'fill-rose-500 text-rose-500' : ''}`}
                      />
                      {listing.isFavourited ? 'Saved' : 'Save Favourite'}
                    </button>
                    {isAuthenticated && (
                      <button
                        type="button"
                        onClick={() => setShowReportModal(true)}
                        className="btn-secondary !px-3"
                        title="Report listing"
                        aria-label="Report listing"
                      >
                        <Flag className="h-4 w-4 text-slate-500" />
                      </button>
                    )}
                  </div>

                  {isAdmin && (
                    <Link to="/admin/listings" className="btn-secondary w-full text-xs">
                      Moderate in Admin Console
                    </Link>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Owner card */}
          {listing.owner && (
            <Link
              to={`/profile/${listing.owner._id}`}
              className="card flex items-center gap-4 p-5 transition hover:border-brand-300"
            >
              <Avatar src={listing.owner.avatar?.url} name={listing.owner.name} size="lg" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-base font-bold text-slate-900">{listing.owner.name}</p>
                <div className="mt-0.5 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                  <StarRating
                    value={listing.owner.ratingAverage}
                    count={listing.owner.ratingCount}
                  />
                  <span>{listing.owner.completedTradesCount || 0} trades completed</span>
                </div>
                {listing.owner.location && (
                  <p className="mt-1 text-xs text-slate-500">{listing.owner.location}</p>
                )}
              </div>
              <span className="text-xs font-semibold text-brand-600">View profile &rarr;</span>
            </Link>
          )}
        </div>
      </div>

      {/* Related listings */}
      {related.length > 0 && (
        <section className="mt-14">
          <h2 className="text-xl font-bold text-slate-900">More in {listing.category}</h2>
          <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((item) => (
              <ListingCard key={item._id} listing={item} />
            ))}
          </div>
        </section>
      )}

      {/* Propose Barter Modal */}
      {showRequestModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="card w-full max-w-lg p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">Propose a Barter Exchange</h3>
              <button
                type="button"
                onClick={() => setShowRequestModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="mt-1 text-sm text-slate-500">
              You are requesting <strong className="text-slate-800">{listing.title}</strong>. Choose
              one of your active listings to offer in return.
            </p>

            {myListings.length === 0 ? (
              <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                <p className="font-semibold">You don&apos;t have any active listings yet.</p>
                <p className="mt-1 text-xs">
                  Create a listing describing what you offer first, then come back to propose a swap.
                </p>
                <Link to="/listings/new" className="btn-primary mt-3 !py-2">
                  Create a Listing
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSendRequest} className="mt-5 space-y-4">
                <div>
                  <label htmlFor="offerSelect" className="label-text">
                    Select your listing to offer
                  </label>
                  <select
                    id="offerSelect"
                    required
                    value={selectedOfferId}
                    onChange={(e) => setSelectedOfferId(e.target.value)}
                    className="input-field"
                  >
                    {myListings.map((item) => (
                      <option key={item._id} value={item._id}>
                        {item.title} ({item.category})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="requestMsg" className="label-text">
                    Message to {listing.owner?.name} (optional)
                  </label>
                  <textarea
                    id="requestMsg"
                    rows={3}
                    value={requestMessage}
                    onChange={(e) => setRequestMessage(e.target.value)}
                    className="input-field"
                    placeholder="Introduce your offer, condition details, or preferred meetup..."
                  />
                </div>

                <div className="flex justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowRequestModal(false)}
                    className="btn-secondary"
                  >
                    Cancel
                  </button>
                  <button type="submit" disabled={sendingRequest} className="btn-primary">
                    {sendingRequest && <Loader2 className="h-4 w-4 animate-spin" />}
                    Send Barter Request
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Report Modal */}
      {showReportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="card w-full max-w-md p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">Report Listing</h3>
              <button
                type="button"
                onClick={() => setShowReportModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleReportSubmit} className="mt-4 space-y-4">
              <div>
                <label className="label-text">Reason</label>
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="input-field"
                >
                  {REPORT_REASONS.map((r) => (
                    <option key={r.value} value={r.value}>{r.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label-text">Additional details</label>
                <textarea
                  rows={3}
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  className="input-field"
                  placeholder="Briefly explain what seems wrong..."
                />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowReportModal(false)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={sendingReport} className="btn-danger">
                  {sendingReport && <Loader2 className="h-4 w-4 animate-spin" />}
                  Submit Report
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
