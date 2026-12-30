import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowLeftRight,
  CheckCircle2,
  Clock,
  Loader2,
  MessageSquare,
  Star,
  XCircle,
} from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Avatar } from '../../components/Avatar';
import { StarRating } from '../../components/StarRating';
import { StatusBadge } from '../../components/StatusBadge';
import { ErrorAlert, LoadingSpinner } from '../../components/Feedback';
import { formatDateTime, getErrorMessage } from '../../utils/formatters';

export const TradeDetailsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();

  const [trade, setTrade] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [conversationId, setConversationId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Coordination notes form
  const [agreedNotes, setAgreedNotes] = useState('');
  const [meetupDetails, setMeetupDetails] = useState('');
  const [savingDetails, setSavingDetails] = useState(false);

  // Action states
  const [confirming, setConfirming] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  // Review form
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get(`/trades/${id}`);
      setTrade(data.trade);
      setReviews(data.reviews || []);
      setConversationId(data.conversationId || null);
      setAgreedNotes(data.trade.agreedNotes || '');
      setMeetupDetails(data.trade.meetupDetails || '');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSaveDetails = async (e) => {
    e.preventDefault();
    setSavingDetails(true);
    try {
      const { data } = await api.patch(`/trades/${id}/details`, {
        agreedNotes,
        meetupDetails,
      });
      setTrade((prev) => ({ ...prev, ...data.trade }));
      toast.success('Coordination details updated.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingDetails(false);
    }
  };

  const handleConfirmComplete = async () => {
    if (
      !window.confirm(
        'Confirm that you have completed your side of this exchange? The trade becomes completed once BOTH parties confirm.'
      )
    ) {
      return;
    }
    setConfirming(true);
    try {
      const { data } = await api.post(`/trades/${id}/confirm-complete`);
      setTrade((prev) => ({ ...prev, ...data.trade }));
      toast.success(data.message);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setConfirming(false);
    }
  };

  const handleCancel = async () => {
    const reason = window.prompt('Optional: Enter a reason for cancelling this trade:');
    if (reason === null) return;
    setCancelling(true);
    try {
      const { data } = await api.post(`/trades/${id}/cancel`, { reason });
      setTrade((prev) => ({ ...prev, ...data.trade }));
      toast.success(data.message);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setCancelling(false);
    }
  };

  const handleOpenChat = async () => {
    if (conversationId) {
      navigate(`/messages?conversation=${conversationId}`);
      return;
    }
    try {
      const { data } = await api.post('/conversations', { tradeId: id });
      navigate(`/messages?conversation=${data.conversation._id}`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    setSubmittingReview(true);
    try {
      await api.post('/reviews', { tradeId: id, rating, comment });
      toast.success('Thank you! Your review has been published.');
      setComment('');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading trade details..." />;
  if (error || !trade) return <ErrorAlert message={error || 'Trade not found.'} onRetry={load} />;

  const isInitiator = trade.initiator?._id === user?._id;
  const partner = isInitiator ? trade.responder : trade.initiator;
  const myConfirmed = isInitiator
    ? trade.confirmations?.initiatorConfirmed
    : trade.confirmations?.responderConfirmed;
  const partnerConfirmed = isInitiator
    ? trade.confirmations?.responderConfirmed
    : trade.confirmations?.initiatorConfirmed;
  const hasReviewed = trade.hasReviewed || reviews.some((r) => r.reviewer?._id === user?._id);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            to="/trades"
            className="mb-2 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800"
          >
            <ArrowLeft className="h-4 w-4" /> Back to Trades
          </Link>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-extrabold text-slate-900">Trade Details</h1>
            <StatusBadge status={trade.status} />
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Created {formatDateTime(trade.createdAt)}
            {trade.completedAt && ` · Completed ${formatDateTime(trade.completedAt)}`}
          </p>
        </div>

        <button type="button" onClick={handleOpenChat} className="btn-secondary">
          <MessageSquare className="h-4 w-4" />
          Open Trade Chat
        </button>
      </div>

      {/* Exchange Pair */}
      <div className="card p-6">
        <div className="grid items-center gap-4 md:grid-cols-11">
          <Link
            to={`/listings/${trade.initiatorListing?._id}`}
            className="rounded-xl border border-slate-200 bg-slate-50 p-4 transition hover:border-brand-300 md:col-span-5"
          >
            <p className="text-[11px] font-bold uppercase text-slate-500">
              {trade.initiator?.name} offers
            </p>
            <p className="mt-1 text-base font-bold text-slate-900">
              {trade.initiatorListing?.title}
            </p>
            <p className="text-xs text-slate-500">{trade.initiatorListing?.category}</p>
          </Link>

          <div className="flex justify-center md:col-span-1">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-100 text-brand-700">
              <ArrowLeftRight className="h-5 w-5" />
            </div>
          </div>

          <Link
            to={`/listings/${trade.responderListing?._id}`}
            className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 transition hover:border-brand-400 md:col-span-5"
          >
            <p className="text-[11px] font-bold uppercase text-emerald-700">
              {trade.responder?.name} offers
            </p>
            <p className="mt-1 text-base font-bold text-slate-900">
              {trade.responderListing?.title}
            </p>
            <p className="text-xs text-slate-600">{trade.responderListing?.category}</p>
          </Link>
        </div>

        {/* Dual Confirmation Status */}
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div
            className={`flex items-center gap-3 rounded-xl border p-4 ${
              myConfirmed ? 'border-emerald-200 bg-emerald-50' : 'border-amber-200 bg-amber-50'
            }`}
          >
            {myConfirmed ? (
              <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-600" />
            ) : (
              <Clock className="h-6 w-6 shrink-0 text-amber-600" />
            )}
            <div>
              <p className="text-sm font-bold text-slate-900">Your Confirmation</p>
              <p className="text-xs text-slate-600">
                {myConfirmed ? 'You confirmed this exchange is complete.' : 'Not yet confirmed.'}
              </p>
            </div>
          </div>

          <div
            className={`flex items-center gap-3 rounded-xl border p-4 ${
              partnerConfirmed ? 'border-emerald-200 bg-emerald-50' : 'border-slate-200 bg-slate-50'
            }`}
          >
            {partnerConfirmed ? (
              <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-600" />
            ) : (
              <Clock className="h-6 w-6 shrink-0 text-slate-400" />
            )}
            <div>
              <p className="text-sm font-bold text-slate-900">{partner?.name}&apos;s Confirmation</p>
              <p className="text-xs text-slate-600">
                {partnerConfirmed ? 'Confirmed complete.' : 'Waiting for confirmation.'}
              </p>
            </div>
          </div>
        </div>

        {trade.status === 'in_progress' && (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
            <button
              type="button"
              disabled={cancelling}
              onClick={handleCancel}
              className="btn-secondary text-rose-600 hover:bg-rose-50"
            >
              <XCircle className="h-4 w-4" /> Cancel Trade
            </button>

            {!myConfirmed && (
              <button
                type="button"
                disabled={confirming}
                onClick={handleConfirmComplete}
                className="btn-primary !px-6"
              >
                {confirming ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" />
                )}
                Confirm Exchange Completed
              </button>
            )}
          </div>
        )}
      </div>

      {/* Coordination Notes */}
      {trade.status === 'in_progress' && (
        <form onSubmit={handleSaveDetails} className="card space-y-4 p-6">
          <h2 className="text-lg font-bold text-slate-900">Exchange Coordination Details</h2>
          <div>
            <label htmlFor="meetupDetails" className="label-text">
              Meetup location / delivery method / time
            </label>
            <input
              id="meetupDetails"
              type="text"
              value={meetupDetails}
              onChange={(e) => setMeetupDetails(e.target.value)}
              className="input-field"
              placeholder="e.g., Central Library cafe, Saturday at 2:00 PM"
            />
          </div>
          <div>
            <label htmlFor="agreedNotes" className="label-text">Agreed terms &amp; notes</label>
            <textarea
              id="agreedNotes"
              rows={3}
              value={agreedNotes}
              onChange={(e) => setAgreedNotes(e.target.value)}
              className="input-field"
              placeholder="Accessories included, warranty details, deliverables..."
            />
          </div>
          <div className="flex justify-end">
            <button type="submit" disabled={savingDetails} className="btn-primary">
              {savingDetails && <Loader2 className="h-4 w-4 animate-spin" />}
              Save Details
            </button>
          </div>
        </form>
      )}

      {/* Post-Trade Review Section */}
      {trade.status === 'completed' && (
        <div className="card p-6">
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <Star className="h-5 w-5 text-amber-500" />
            Trade Reviews
          </h2>

          {!hasReviewed && (
            <form onSubmit={handleSubmitReview} className="mt-4 space-y-4 rounded-xl border border-brand-100 bg-brand-50/40 p-4">
              <p className="text-sm font-semibold text-slate-800">
                How was your exchange with {partner?.name}?
              </p>
              <StarRating value={rating} interactive onChange={setRating} size="lg" />
              <textarea
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                className="input-field"
                placeholder="Share a brief review about communication, item condition, or reliability..."
              />
              <button type="submit" disabled={submittingReview} className="btn-primary">
                {submittingReview && <Loader2 className="h-4 w-4 animate-spin" />}
                Submit Review
              </button>
            </form>
          )}

          {reviews.length > 0 && (
            <div className="mt-5 space-y-3">
              {reviews.map((rev) => (
                <div key={rev._id} className="rounded-xl border border-slate-200 bg-white p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <Avatar src={rev.reviewer?.avatar?.url} name={rev.reviewer?.name} size="sm" />
                      <span className="text-sm font-bold text-slate-900">{rev.reviewer?.name}</span>
                    </div>
                    <StarRating value={rev.rating} />
                  </div>
                  {rev.comment && (
                    <p className="mt-2 text-sm text-slate-600">{rev.comment}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
