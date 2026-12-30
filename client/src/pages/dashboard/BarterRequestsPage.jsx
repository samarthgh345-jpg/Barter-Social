import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeftRight, Check, Inbox, Loader2, MessageSquare, X } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Avatar } from '../../components/Avatar';
import { StatusBadge } from '../../components/StatusBadge';
import { EmptyState, ErrorAlert, LoadingSpinner } from '../../components/Feedback';
import { formatDateTime, getErrorMessage } from '../../utils/formatters';

export const BarterRequestsPage = ({ mode = 'incoming' }) => {
  const isIncoming = mode === 'incoming';
  const toast = useToast();
  const navigate = useNavigate();

  const [requests, setRequests] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actingId, setActingId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const endpoint = isIncoming ? '/requests/incoming' : '/requests/outgoing';
      const query = statusFilter !== 'all' ? `?status=${statusFilter}` : '';
      const { data } = await api.get(`${endpoint}${query}`);
      setRequests(data.requests || []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [isIncoming, statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const handleStatusChange = async (requestId, nextStatus) => {
    const label = nextStatus === 'accepted' ? 'accept' : nextStatus === 'rejected' ? 'reject' : 'cancel';
    if (!window.confirm(`Are you sure you want to ${label} this barter request?`)) return;

    setActingId(requestId);
    try {
      const { data } = await api.patch(`/requests/${requestId}/status`, { status: nextStatus });
      toast.success(data.message);
      if (nextStatus === 'accepted' && data.trade?._id) {
        navigate(`/trades/${data.trade._id}`);
      } else {
        load();
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setActingId(null);
    }
  };

  const handleOpenChat = async (requestId) => {
    try {
      const { data } = await api.post('/conversations', { barterRequestId: requestId });
      navigate(`/messages?conversation=${data.conversation._id}`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            {isIncoming ? 'Incoming Barter Requests' : 'Outgoing Barter Requests'}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {isIncoming
              ? 'Review exchange proposals other users sent for your listings.'
              : 'Track barter offers you have sent to other members.'}
          </p>
        </div>

        <div className="flex rounded-xl border border-slate-200 bg-white p-1">
          <Link
            to="/requests/incoming"
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
              isIncoming ? 'bg-brand-600 text-white' : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            Incoming
          </Link>
          <Link
            to="/requests/outgoing"
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
              !isIncoming ? 'bg-brand-600 text-white' : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            Outgoing
          </Link>
        </div>
      </div>

      {/* Status filter */}
      <div className="flex flex-wrap gap-2">
        {['all', 'pending', 'accepted', 'rejected', 'cancelled', 'completed'].map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setStatusFilter(s)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize transition ${
              statusFilter === s
                ? 'bg-slate-900 text-white'
                : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSpinner label="Loading barter requests..." />
      ) : error ? (
        <ErrorAlert message={error} onRetry={load} />
      ) : requests.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title={`No ${statusFilter === 'all' ? '' : statusFilter + ' '}${mode} requests`}
          description={
            isIncoming
              ? 'When other users propose swaps for your listings, they will appear here.'
              : 'Explore listings and propose a barter swap to get started.'
          }
          action={
            !isIncoming && (
              <Link to="/explore" className="btn-primary">
                Explore Listings
              </Link>
            )
          }
        />
      ) : (
        <div className="space-y-4">
          {requests.map((req) => {
            const otherUser = isIncoming ? req.sender : req.receiver;
            return (
              <div key={req._id} className="card p-5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-3">
                    <Avatar src={otherUser?.avatar?.url} name={otherUser?.name} size="md" />
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        {isIncoming ? `${otherUser?.name} wants to swap` : `Proposed to ${otherUser?.name}`}
                      </p>
                      <p className="text-xs text-slate-500">{formatDateTime(req.createdAt)}</p>
                    </div>
                  </div>
                  <StatusBadge status={req.status} />
                </div>

                {/* Swap comparison */}
                <div className="mt-4 grid items-center gap-3 md:grid-cols-11">
                  <Link
                    to={`/listings/${req.offeredListing?._id}`}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-3 transition hover:border-brand-300 md:col-span-5"
                  >
                    <p className="text-[11px] font-bold uppercase text-slate-500">
                      {isIncoming ? 'They offer' : 'You offered'}
                    </p>
                    <p className="mt-1 font-bold text-slate-900">{req.offeredListing?.title}</p>
                    <p className="text-xs text-slate-500">{req.offeredListing?.category}</p>
                  </Link>

                  <div className="flex justify-center md:col-span-1">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-100 text-brand-700">
                      <ArrowLeftRight className="h-4 w-4" />
                    </div>
                  </div>

                  <Link
                    to={`/listings/${req.requestedListing?._id}`}
                    className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 transition hover:border-brand-400 md:col-span-5"
                  >
                    <p className="text-[11px] font-bold uppercase text-emerald-700">
                      {isIncoming ? 'For your listing' : 'For their listing'}
                    </p>
                    <p className="mt-1 font-bold text-slate-900">{req.requestedListing?.title}</p>
                    <p className="text-xs text-slate-600">{req.requestedListing?.category}</p>
                  </Link>
                </div>

                {req.message && (
                  <p className="mt-3 rounded-xl bg-slate-50 px-3.5 py-2.5 text-sm text-slate-700">
                    &ldquo;{req.message}&rdquo;
                  </p>
                )}

                {/* Actions */}
                <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => handleOpenChat(req._id)}
                    className="btn-secondary !py-2 text-xs"
                  >
                    <MessageSquare className="h-3.5 w-3.5" /> Message
                  </button>

                  {req.status === 'pending' && isIncoming && (
                    <>
                      <button
                        type="button"
                        disabled={actingId === req._id}
                        onClick={() => handleStatusChange(req._id, 'rejected')}
                        className="btn-secondary !py-2 text-xs text-rose-600 hover:bg-rose-50"
                      >
                        <X className="h-3.5 w-3.5" /> Decline
                      </button>
                      <button
                        type="button"
                        disabled={actingId === req._id}
                        onClick={() => handleStatusChange(req._id, 'accepted')}
                        className="btn-primary !py-2 text-xs"
                      >
                        {actingId === req._id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Check className="h-3.5 w-3.5" />
                        )}
                        Accept Swap
                      </button>
                    </>
                  )}

                  {req.status === 'pending' && !isIncoming && (
                    <button
                      type="button"
                      disabled={actingId === req._id}
                      onClick={() => handleStatusChange(req._id, 'cancelled')}
                      className="btn-danger !py-2 text-xs"
                    >
                      Cancel Request
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
