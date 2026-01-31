import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { communityApi } from '../api/client';
import { PaymentModal } from '../components/PaymentModal';
import { resolveMediaUrl } from '../api/client';

const POLL_INTERVAL = 3000;

export function CommunityDashboardView() {
  const { slug } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [community, setCommunity] = useState(null);
  const [channels, setChannels] = useState([]);
  const [members, setMembers] = useState([]);
  const [selectedChannel, setSelectedChannel] = useState(null);
  const [messages, setMessages] = useState([]);
  const [messageText, setMessageText] = useState('');
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState('');
  const [paymentModal, setPaymentModal] = useState(null);
  const [isMember, setIsMember] = useState(false);
  const messagesEndRef = useRef(null);
  const pollRef = useRef(null);

  const scrollToBottom = () => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });

  const loadCommunity = useCallback(() => {
    if (!slug) return;
    communityApi.get(slug).then(setCommunity).catch(() => setCommunity(null));
  }, [slug]);

  const loadDashboard = useCallback(() => {
    if (!slug || !user) return;
    Promise.all([
      communityApi.channels(slug),
      communityApi.members(slug),
    ])
      .then(([ch, mem]) => {
        setChannels(ch || []);
        setMembers(mem || []);
        setIsMember(true);
        if ((ch || []).length > 0 && !selectedChannel) {
          setSelectedChannel(ch[0]);
        }
      })
      .catch(() => setIsMember(false))
      .finally(() => setLoading(false));
  }, [slug, user]);

  const loadMessages = useCallback(() => {
    if (!slug || !selectedChannel?.id) return;
    communityApi.channelMessages(slug, selectedChannel.id).then((msgs) => {
      setMessages(Array.isArray(msgs) ? msgs : []);
      setTimeout(scrollToBottom, 100);
    }).catch(() => setMessages([]));
  }, [slug, selectedChannel?.id]);

  useEffect(() => {
    loadCommunity();
  }, [loadCommunity]);

  useEffect(() => {
    if (!slug || !user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    loadDashboard();
  }, [slug, user]);

  useEffect(() => {
    if (!isMember || !selectedChannel) return;
    loadMessages();
    pollRef.current = setInterval(loadMessages, POLL_INTERVAL);
    return () => clearInterval(pollRef.current);
  }, [isMember, selectedChannel?.id, slug]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleJoin = async () => {
    if (!user) {
      setError('Please login to join');
      return;
    }
    setJoining(true);
    setError('');
    try {
      const result = await communityApi.join(slug).catch((e) => e);
      if (result?.status === 'payment_required') {
        setPaymentModal({
          amount: result.amount,
          communityId: result.communityId,
          ownerId: result.ownerId,
        });
        setJoining(false);
        return;
      }
      if (result?.status === 'joined') {
        setError('');
        setIsMember(true);
        loadDashboard();
      }
    } catch (e) {
      setError(e?.error || e?.message || 'Join failed');
    } finally {
      setJoining(false);
    }
  };

  const handlePaymentSuccess = async (transactionId) => {
    setJoining(true);
    setError('');
    try {
      await communityApi.join(slug, transactionId);
      setPaymentModal(null);
      setIsMember(true);
      loadDashboard();
    } catch (e) {
      setError(e?.error || e?.message || 'Join failed');
    } finally {
      setJoining(false);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    const content = messageText.trim();
    if (!content || !selectedChannel) return;
    setMessageText('');
    try {
      const msg = await communityApi.sendMessage(slug, selectedChannel.id, content);
      setMessages((prev) => [...prev, msg]);
      scrollToBottom();
    } catch (err) {
      console.error(err);
    }
  };

  const channelsByCategory = channels.reduce((acc, ch) => {
    const cat = ch.category || 'general';
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(ch);
    return acc;
  }, {});

  if (loading && !community) {
    return <div className="dashboard-loading">Loading...</div>;
  }
  if (!community) {
    return (
      <div className="dashboard-error">
        <p>Community not found.</p>
        <Link to="/communities">Browse communities</Link>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="community-dashboard-gate">
        <div className="dashboard-gate-card">
          <h2>Join {community.name}</h2>
          <p>{community.description}</p>
          <p className="gate-hint">Please log in to access this community.</p>
          <Link to={`/login?redirect=/community/${slug}/dashboard`} className="btn-primary">Log In</Link>
        </div>
      </div>
    );
  }

  if (!isMember) {
    return (
      <div className="community-dashboard-gate">
        <div className="dashboard-gate-card">
          <div className="gate-community-header">
            <span className="gate-icon">{community.icon || '💻'}</span>
            <h2>{community.name}</h2>
          </div>
          <p>{community.description}</p>
          {error && <p className="gate-error">{error}</p>}
          <button
            className="btn-primary"
            onClick={handleJoin}
            disabled={joining}
          >
            {joining ? 'Processing...' : community.membership_fee > 0 ? `Join - ₦${community.membership_fee}` : 'Join Community'}
          </button>
        </div>
        {paymentModal && (
          <PaymentModal
            open
            onClose={() => setPaymentModal(null)}
            onSuccess={handlePaymentSuccess}
            amount={paymentModal.amount}
            communityId={paymentModal.communityId}
            ownerId={paymentModal.ownerId}
          />
        )}
      </div>
    );
  }

  return (
    <div className="community-dashboard">
      <aside className="dashboard-sidebar-left">
        <div className="sidebar-header">
          <Link to="/communities" className="sidebar-back">← Communities</Link>
          <h3 className="sidebar-community-name">
            <span className="sidebar-icon">{community.icon || '💻'}</span>
            {community.name}
          </h3>
        </div>
        <nav className="channel-list">
          {Object.entries(channelsByCategory).map(([category, chs]) => (
            <div key={category} className="channel-category">
              <span className="category-name">{category}</span>
              {chs.map((ch) => (
                <button
                  key={ch.id}
                  type="button"
                  className={`channel-item ${selectedChannel?.id === ch.id ? 'active' : ''}`}
                  onClick={() => setSelectedChannel(ch)}
                >
                  <span className="channel-prefix">#</span>
                  {ch.name}
                </button>
              ))}
            </div>
          ))}
          {channels.length === 0 && <p className="no-channels">No channels yet.</p>}
        </nav>
      </aside>

      <main className="dashboard-main">
        {selectedChannel ? (
          <>
            <header className="chat-header">
              <span className="chat-channel-name">#{selectedChannel.name}</span>
            </header>
            <div className="chat-messages">
              {messages.map((m) => (
                <div key={m.id} className="chat-message">
                  <div className="message-avatar">👤</div>
                  <div className="message-body">
                    <span className="message-author">{m.author?.display_name || m.author?.email || 'User'}</span>
                    <span className="message-time">
                      {m.created_at ? new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                    </span>
                    <p className="message-content">{m.content}</p>
                    {m.attachment_url && (
                      <img src={resolveMediaUrl(m.attachment_url)} alt="" className="message-attachment" />
                    )}
                  </div>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>
            <form className="chat-input-form" onSubmit={handleSendMessage}>
              <input
                type="text"
                className="chat-input"
                placeholder={`Message #${selectedChannel.name}`}
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
              />
              <button type="submit" className="chat-send-btn" disabled={!messageText.trim()}>
                Send
              </button>
            </form>
          </>
        ) : (
          <div className="chat-placeholder">
            <p>Select a channel to start chatting.</p>
          </div>
        )}
      </main>

      <aside className="dashboard-sidebar-right">
        <h4 className="members-header">Members — {members.length}</h4>
        <ul className="members-list">
          {members.map((m, i) => (
            <li key={m.user?.id || i} className="member-item">
              <span className="member-avatar">👤</span>
              <span className="member-name">{m.user?.display_name || m.user?.email || 'User'}</span>
              <span className={`member-role role-${(m.role_label || 'Member').toLowerCase()}`}>
                {m.role_label || 'Member'}
              </span>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}
