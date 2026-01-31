import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { communityApi } from '../api/client';
import { PaymentModal } from '../components/PaymentModal';

export function CommunityDetailView() {
  const { slug } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [community, setCommunity] = useState(null);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState('');
  const [paymentModal, setPaymentModal] = useState(null);
  const [isMember, setIsMember] = useState(false);

  useEffect(() => {
    if (!slug) return setLoading(false);
    setLoading(true);
    communityApi.get(slug)
      .then((c) => { setCommunity(c); setError(''); })
      .catch(() => setCommunity(null))
      .finally(() => setLoading(false));
  }, [slug]);

  useEffect(() => {
    if (!slug || !user) return;
    communityApi.isMember(slug).then((r) => setIsMember(!!r?.is_member)).catch(() => setIsMember(false));
  }, [slug, user]);

  const handleJoin = async () => {
    if (!user) {
      setError('Please login to join');
      return;
    }
    setJoining(true);
    setError('');
    try {
      let result = await communityApi.join(slug).catch((e) => e);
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
        navigate(`/community/${slug}/dashboard`);
      }
    } catch (e) {
      setError(e.error || e.message || 'Join failed');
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
      setError('');
      setIsMember(true);
      navigate(`/community/${slug}/dashboard`);
    } catch (e) {
      setError(e.error || e.message || 'Join failed');
    } finally {
      setJoining(false);
    }
  };

  if (loading) return <div className="container" style={{ paddingTop: 100 }}>Loading...</div>;
  if (!community) return <div className="container" style={{ paddingTop: 100 }}><p>Community not found. Check the URL or <Link to="/communities">browse communities</Link>.</p></div>;

  return (
    <section className="community-hero" style={{ paddingTop: 100 }}>
      <div className="container">
        <div className="community-header">
          <div className="community-avatar">{community.icon || '💻'}</div>
          <div className="community-info">
            <span className="community-badge">{community.category}</span>
            <h1>{community.name}</h1>
            <p>{community.description}</p>
          </div>
        </div>
        <div className="community-actions">
          {isMember ? (
            <button className="btn-join-community" onClick={() => navigate(`/community/${slug}/dashboard`)}>
              Open Dashboard
            </button>
          ) : (
            <button className="btn-join-community" onClick={handleJoin} disabled={joining}>
              {joining ? 'Processing...' : community.membership_fee > 0 ? `Join - ₦${community.membership_fee}` : 'Join Community'}
            </button>
          )}
          {error && <span style={{ color: 'var(--color-orange)' }}>{error}</span>}
        </div>
      </div>
      {paymentModal && (
        <PaymentModal
          open={!!paymentModal}
          onClose={() => setPaymentModal(null)}
          onSuccess={handlePaymentSuccess}
          amount={paymentModal.amount}
          communityId={paymentModal.communityId}
          ownerId={paymentModal.ownerId}
        />
      )}
    </section>
  );
}
