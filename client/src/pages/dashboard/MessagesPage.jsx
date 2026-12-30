import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Loader2, MessageSquare, Send, Wifi, WifiOff } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { useToast } from '../../context/ToastContext';
import { Avatar } from '../../components/Avatar';
import { EmptyState, LoadingSpinner } from '../../components/Feedback';
import { formatDateTime, getErrorMessage, timeAgo } from '../../utils/formatters';

export const MessagesPage = () => {
  const { user } = useAuth();
  const { socket, isConnected } = useSocket();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [conversations, setConversations] = useState([]);
  const [activeId, setActiveId] = useState(searchParams.get('conversation') || null);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [loadingConvs, setLoadingConvs] = useState(true);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [sending, setSending] = useState(false);
  const [typingUser, setTypingUser] = useState('');

  const bottomRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  const loadConversations = useCallback(async () => {
    try {
      const { data } = await api.get('/conversations');
      const list = data.conversations || [];
      setConversations(list);
      setActiveId((prev) => prev || list[0]?._id || null);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoadingConvs(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  const loadMessages = useCallback(async (conversationId, silent = false) => {
    if (!conversationId) return;
    if (!silent) setLoadingMsgs(true);
    try {
      const { data } = await api.get(`/conversations/${conversationId}/messages`);
      setMessages(data.messages || []);
      setConversations((prev) =>
        prev.map((c) => (c._id === conversationId ? { ...c, unreadCount: 0 } : c))
      );
    } catch (err) {
      if (!silent) toast.error(getErrorMessage(err));
    } finally {
      if (!silent) setLoadingMsgs(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!activeId) return;
    loadMessages(activeId);
    setSearchParams({ conversation: activeId }, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeId, loadMessages]);

  // Socket.IO room subscription & real-time events
  useEffect(() => {
    if (!socket || !activeId) return;
    socket.emit('conversation:join', activeId);

    const handleNewMessage = (msg) => {
      if (msg.conversation === activeId) {
        setMessages((prev) => {
          if (prev.some((m) => m._id === msg._id)) return prev;
          return [...prev, msg];
        });
      }
      setConversations((prev) =>
        prev.map((c) =>
          c._id === msg.conversation
            ? { ...c, lastMessage: { text: msg.text, sender: msg.sender?._id, createdAt: msg.createdAt } }
            : c
        )
      );
    };

    const handleTyping = (payload) => {
      if (payload.conversationId === activeId && payload.userId !== user?._id) {
        setTypingUser(payload.isTyping ? payload.name : '');
      }
    };

    socket.on('message:new', handleNewMessage);
    socket.on('typing:update', handleTyping);

    return () => {
      socket.emit('conversation:leave', activeId);
      socket.off('message:new', handleNewMessage);
      socket.off('typing:update', handleTyping);
      setTypingUser('');
    };
  }, [socket, activeId, user?._id]);

  // Reliable REST polling fallback when Socket.IO is disconnected
  useEffect(() => {
    if (isConnected || !activeId) return;
    const interval = setInterval(() => {
      loadMessages(activeId, true);
    }, 6000);
    return () => clearInterval(interval);
  }, [isConnected, activeId, loadMessages]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleDraftChange = (e) => {
    setDraft(e.target.value);
    if (socket && activeId) {
      socket.emit('typing:start', activeId);
      clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = setTimeout(() => {
        socket.emit('typing:stop', activeId);
      }, 1500);
    }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || !activeId || sending) return;

    setSending(true);
    try {
      const { data } = await api.post(`/conversations/${activeId}/messages`, { text });
      setMessages((prev) => {
        if (prev.some((m) => m._id === data.message._id)) return prev;
        return [...prev, data.message];
      });
      setDraft('');
      setConversations((prev) =>
        prev.map((c) =>
          c._id === activeId
            ? { ...c, lastMessage: { text, sender: user._id, createdAt: data.message.createdAt } }
            : c
        )
      );
      if (socket) socket.emit('typing:stop', activeId);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSending(false);
    }
  };

  const activeConversation = conversations.find((c) => c._id === activeId);
  const partner = activeConversation?.participants?.find((p) => p._id !== user?._id);

  if (loadingConvs) return <LoadingSpinner label="Loading conversations..." />;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Messages</h1>
          <p className="text-sm text-slate-500">Negotiate barter terms and coordinate exchanges.</p>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
            isConnected
              ? 'bg-emerald-50 text-emerald-700'
              : 'bg-amber-50 text-amber-700'
          }`}
        >
          {isConnected ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
          {isConnected ? 'Live' : 'Standard Sync'}
        </span>
      </div>

      {conversations.length === 0 ? (
        <EmptyState
          icon={MessageSquare}
          title="No conversations yet"
          description="Open a conversation from any incoming or outgoing barter request or active trade."
        />
      ) : (
        <div className="card grid h-[calc(100vh-16rem)] min-h-[480px] overflow-hidden md:grid-cols-12">
          {/* Conversations list */}
          <div className="flex flex-col overflow-y-auto border-b border-slate-200 md:col-span-4 md:border-b-0 md:border-r">
            {conversations.map((conv) => {
              const other = conv.participants?.find((p) => p._id !== user?._id);
              const isSelected = conv._id === activeId;
              return (
                <button
                  key={conv._id}
                  type="button"
                  onClick={() => setActiveId(conv._id)}
                  className={`flex items-start gap-3 border-b border-slate-100 p-4 text-left transition ${
                    isSelected ? 'bg-brand-50' : 'hover:bg-slate-50'
                  }`}
                >
                  <Avatar src={other?.avatar?.url} name={other?.name} size="md" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-bold text-slate-900">
                        {other?.name || 'User'}
                      </p>
                      {conv.lastMessage?.createdAt && (
                        <span className="shrink-0 text-[11px] text-slate-400">
                          {timeAgo(conv.lastMessage.createdAt)}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 truncate text-xs text-slate-500">
                      {conv.lastMessage?.text || 'No messages yet'}
                    </p>
                    {conv.barterRequest?.requestedListing?.title && (
                      <p className="mt-1 truncate text-[11px] font-medium text-brand-700">
                        Re: {conv.barterRequest.requestedListing.title}
                      </p>
                    )}
                  </div>
                  {conv.unreadCount > 0 && (
                    <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-brand-600 px-1.5 text-[10px] font-bold text-white">
                      {conv.unreadCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Chat panel */}
          <div className="flex flex-col md:col-span-8">
            {activeConversation ? (
              <>
                <div className="flex items-center gap-3 border-b border-slate-200 px-5 py-3.5">
                  <Avatar src={partner?.avatar?.url} name={partner?.name} size="md" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-900">{partner?.name}</p>
                    {typingUser && (
                      <p className="text-xs font-medium text-brand-600">{typingUser} is typing...</p>
                    )}
                  </div>
                </div>

                <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50/70 p-4">
                  {loadingMsgs ? (
                    <LoadingSpinner label="Loading messages..." />
                  ) : messages.length === 0 ? (
                    <p className="py-12 text-center text-sm text-slate-400">
                      Start the conversation to coordinate your barter exchange!
                    </p>
                  ) : (
                    messages.map((msg) => {
                      const isMine = msg.sender?._id === user?._id || msg.sender === user?._id;
                      return (
                        <div
                          key={msg._id}
                          className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
                        >
                          <div
                            className={`max-w-[78%] rounded-2xl px-4 py-2.5 shadow-sm ${
                              isMine
                                ? 'rounded-br-sm bg-brand-600 text-white'
                                : 'rounded-bl-sm border border-slate-200 bg-white text-slate-900'
                            }`}
                          >
                            <p className="whitespace-pre-wrap text-sm">{msg.text}</p>
                            <p
                              className={`mt-1 text-[10px] ${
                                isMine ? 'text-emerald-100' : 'text-slate-400'
                              }`}
                            >
                              {formatDateTime(msg.createdAt)}
                            </p>
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={bottomRef} />
                </div>

                <form
                  onSubmit={handleSend}
                  className="flex items-center gap-2 border-t border-slate-200 bg-white p-3"
                >
                  <input
                    type="text"
                    value={draft}
                    onChange={handleDraftChange}
                    placeholder="Type a message..."
                    maxLength={2000}
                    className="input-field flex-1"
                  />
                  <button
                    type="submit"
                    disabled={!draft.trim() || sending}
                    className="btn-primary !px-4"
                    aria-label="Send message"
                  >
                    {sending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4" />
                    )}
                  </button>
                </form>
              </>
            ) : (
              <div className="flex flex-1 items-center justify-center text-sm text-slate-400">
                Select a conversation to view messages
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
