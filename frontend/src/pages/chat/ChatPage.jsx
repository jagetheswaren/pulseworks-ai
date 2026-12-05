import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Send } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { chatService } from '../../services/endpoints';
import { extractErrorMessage } from '../../services/api';
import { formatTimeOnly } from '../../utils/formatDate';
import Avatar from '../../components/ui/Avatar';
import EmptyState from '../../components/ui/EmptyState';
import { Skeleton } from '../../components/ui/Skeleton';

const buildConversationId = (idA, idB) => [String(idA), String(idB)].sort().join('_');

export default function ChatPage() {
  const { userId: routePeerId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { socket, onlineUserIds } = useSocket();

  const [conversations, setConversations] = useState([]);
  const [loadingList, setLoadingList] = useState(true);
  const [activePeer, setActivePeer] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [peerTyping, setPeerTyping] = useState(false);

  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  const loadConversations = useCallback(async () => {
    try {
      const res = await chatService.conversations();
      const list = res.data?.conversations || [];
      setConversations(list);

      if (routePeerId) {
        const match = list.find((c) => String(c.peer._id) === String(routePeerId));
        if (match) setActivePeer(match.peer);
      }
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load conversations'));
    } finally {
      setLoadingList(false);
    }
  }, [routePeerId]);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  const loadMessagesForPeer = useCallback(
    async (peer) => {
      if (!peer || !user) return;
      const convId = buildConversationId(user._id, peer._id);
      setLoadingMsgs(true);
      setPeerTyping(false);
      try {
        const res = await chatService.messages(convId);
        setMessages(res.data?.messages || []);
        setConversations((prev) =>
          prev.map((c) => (String(c.peer._id) === String(peer._id) ? { ...c, unreadCount: 0 } : c))
        );
        if (socket) {
          socket.emit('message_read', { conversationId: convId });
        }
      } catch (err) {
        toast.error(extractErrorMessage(err, 'Failed to load messages'));
      } finally {
        setLoadingMsgs(false);
      }
    },
    [user, socket]
  );

  useEffect(() => {
    if (activePeer) {
      loadMessagesForPeer(activePeer);
    }
  }, [activePeer, loadMessagesForPeer]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (!socket || !user) return undefined;

    const onReceiveMessage = (msg) => {
      const senderId = String(msg.sender?._id || msg.sender);
      const receiverId = String(msg.receiver?._id || msg.receiver);
      const activeId = activePeer ? String(activePeer._id) : null;

      if (activeId && (senderId === activeId || receiverId === activeId)) {
        setMessages((prev) => (prev.some((m) => m._id === msg._id) ? prev : [...prev, msg]));
        if (senderId === activeId) {
          socket.emit('message_read', { conversationId: msg.conversationId });
        }
      }

      loadConversations();
    };

    const onUserTyping = ({ from }) => {
      if (activePeer && String(from) === String(activePeer._id)) {
        setPeerTyping(true);
      }
    };

    const onStopTyping = ({ from }) => {
      if (activePeer && String(from) === String(activePeer._id)) {
        setPeerTyping(false);
      }
    };

    socket.on('receive_message', onReceiveMessage);
    socket.on('user_typing', onUserTyping);
    socket.on('user_stop_typing', onStopTyping);

    return () => {
      socket.off('receive_message', onReceiveMessage);
      socket.off('user_typing', onUserTyping);
      socket.off('user_stop_typing', onStopTyping);
    };
  }, [socket, user, activePeer, loadConversations]);

  const handleSelectPeer = (peer) => {
    setActivePeer(peer);
    navigate(`/chat/${peer._id}`);
  };

  const handleDraftChange = (val) => {
    setDraft(val);
    if (!socket || !activePeer) return;
    socket.emit('typing', { to: activePeer._id });
    clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      socket.emit('stop_typing', { to: activePeer._id });
    }, 1000);
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    const content = draft.trim();
    if (!content || !activePeer || sending) return;

    setSending(true);
    setDraft('');

    const convId = buildConversationId(user._id, activePeer._id);
    if (socket?.connected) {
      socket.emit('stop_typing', { to: activePeer._id });
      socket.emit('send_message', { to: activePeer._id, content }, (ack) => {
        setSending(false);
        if (!ack?.success) {
          toast.error(ack?.message || 'Failed to send message');
          setDraft(content);
        }
      });
    } else {
      try {
        const res = await chatService.send(convId, content);
        setMessages((prev) => [...prev, res.data.message]);
        loadConversations();
      } catch (err) {
        toast.error(extractErrorMessage(err, 'Failed to send message'));
        setDraft(content);
      } finally {
        setSending(false);
      }
    }
  };

  return (
    <div className="bg-ink rounded-sheet overflow-hidden border border-line min-h-[75vh] flex flex-col">
      {/* Dark Header Zone (Reference 3 style) */}
      <div className="px-6 py-5 text-white flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">Messages</h1>
          <p className="text-xs text-white/70 mt-0.5">
            {onlineUserIds.length} team member(s) online
          </p>
        </div>
      </div>

      {/* White Rounded Sheet Sliding Up */}
      <div className="flex-1 bg-white rounded-t-sheet grid grid-cols-1 md:grid-cols-12 overflow-hidden">
        {/* Conversation List Pane */}
        <div
          className={`md:col-span-4 border-r border-line overflow-y-auto ${
            activePeer ? 'hidden md:block' : 'block'
          }`}
        >
          <div className="p-4 border-b border-line">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">
              Team conversations
            </h2>
          </div>

          {loadingList ? (
            <div className="p-4 space-y-3">
              {[1, 2, 3].map((n) => (
                <Skeleton key={n} className="h-14 w-full rounded-2xl" />
              ))}
            </div>
          ) : conversations.length === 0 ? (
            <div className="p-6 text-center text-xs text-muted">
              No other active team members found yet.
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {conversations.map(({ conversationId, peer, lastMessage, unreadCount }) => {
                const isOnline = onlineUserIds.includes(String(peer._id));
                const isSelected = activePeer && String(activePeer._id) === String(peer._id);
                return (
                  <li key={conversationId}>
                    <button
                      type="button"
                      onClick={() => handleSelectPeer(peer)}
                      className={`w-full text-left p-4 flex items-center gap-3 transition-colors ${
                        isSelected ? 'bg-peach-soft/50' : 'hover:bg-sand'
                      }`}
                    >
                      <Avatar name={peer.name} size="md" isOnline={isOnline} showStatus />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-semibold text-ink truncate">{peer.name}</p>
                          {lastMessage?.createdAt && (
                            <span className="text-[11px] text-muted shrink-0">
                              {formatTimeOnly(lastMessage.createdAt)}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center justify-between gap-2 mt-0.5">
                          <p className="text-xs text-muted truncate">
                            {lastMessage?.content || 'Start a conversation'}
                          </p>
                          {unreadCount > 0 && (
                            <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-coral text-white text-[11px] font-semibold flex items-center justify-center shrink-0">
                              {unreadCount}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Active Conversation Pane */}
        <div
          className={`md:col-span-8 flex flex-col bg-sand/40 ${
            activePeer ? 'flex' : 'hidden md:flex'
          }`}
        >
          {!activePeer ? (
            <div className="flex-1 flex items-center justify-center p-6">
              <EmptyState
                title="Select a teammate"
                description="Choose a colleague from the left list to start private real-time messaging."
              />
            </div>
          ) : (
            <>
              <div className="bg-white px-5 py-3.5 border-b border-line flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setActivePeer(null);
                    navigate('/chat');
                  }}
                  aria-label="Back to conversations"
                  className="md:hidden w-9 h-9 rounded-full bg-sand flex items-center justify-center text-ink"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <Avatar
                  name={activePeer.name}
                  size="md"
                  isOnline={onlineUserIds.includes(String(activePeer._id))}
                  showStatus
                />
                <div>
                  <p className="text-sm font-semibold text-ink">{activePeer.name}</p>
                  <p className="text-[11px] text-muted">
                    {peerTyping
                      ? 'Typing...'
                      : onlineUserIds.includes(String(activePeer._id))
                      ? 'Online'
                      : 'Offline'}
                  </p>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-5 space-y-3 max-h-[55vh]">
                {loadingMsgs ? (
                  <div className="space-y-3">
                    <Skeleton className="h-12 w-2/3 rounded-2xl" />
                    <Skeleton className="h-12 w-1/2 rounded-2xl ml-auto" />
                  </div>
                ) : messages.length === 0 ? (
                  <p className="text-center text-xs text-muted py-12">
                    No messages yet. Say hello to {activePeer.name}!
                  </p>
                ) : (
                  messages.map((msg) => {
                    const isMine = String(msg.sender?._id || msg.sender) === String(user._id);
                    return (
                      <div
                        key={msg._id}
                        className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                      >
                        <div
                          className={`max-w-[78%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed break-words ${
                            isMine
                              ? 'bg-ink text-white rounded-br-sm'
                              : 'bg-white text-ink border border-line rounded-bl-sm'
                          }`}
                        >
                          {msg.content}
                        </div>
                        <span className="text-[10px] text-muted mt-1 px-1">
                          {formatTimeOnly(msg.createdAt)}
                        </span>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              <form
                onSubmit={handleSendMessage}
                className="bg-white p-3.5 border-t border-line flex items-center gap-2.5"
              >
                <label htmlFor="chat-message-input" className="sr-only">
                  Message text
                </label>
                <input
                  id="chat-message-input"
                  name="message"
                  type="text"
                  value={draft}
                  onChange={(e) => handleDraftChange(e.target.value)}
                  placeholder={`Message ${activePeer.name}...`}
                  className="flex-1 h-11 px-4 rounded-full bg-sand border border-line text-sm text-ink placeholder:text-muted focus:outline-none focus:border-ink focus:bg-white"
                />
                <button
                  type="submit"
                  disabled={!draft.trim() || sending}
                  aria-label="Send message"
                  className="w-11 h-11 rounded-full bg-ink text-white flex items-center justify-center hover:bg-neutral-800 disabled:opacity-40 transition-colors shrink-0"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
