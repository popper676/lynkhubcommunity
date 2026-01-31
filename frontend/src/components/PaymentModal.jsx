import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { purchaseApi } from '../api/client';

export function PaymentModal({ open, onClose, onSuccess, amount, communityId, ownerId, type = 'community', courseId, creatorId }) {
  const { user } = useAuth();
  const [provider, setProvider] = useState('KPay');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handlePay = async () => {
    if (!user) return;
    setLoading(true);
    setError('');
    try {
      let result;
      if (type === 'course') {
        result = await purchaseApi.buyCourse({
          buyerUserId: user.id,
          creatorUserId: creatorId,
          courseId,
          amount: parseFloat(amount),
          paymentProvider: provider,
          region: 'MM',
        });
        // Spring Boot returns transactionId (numeric); support transaction_id for compatibility
        const txId = result?.transactionId ?? result?.transaction_id ?? result?.id;
        if (txId == null) {
          throw new Error('Payment succeeded but no transaction ID received');
        }
        onSuccess(txId);
      } else {
        result = await purchaseApi.joinCommunity({
          buyerUserId: user.id,
          ownerUserId: ownerId,
          communityId,
          amount: parseFloat(amount),
          paymentProvider: provider,
          region: 'MM',
        });
        onSuccess(result.transactionId);
      }
      onClose();
    } catch (e) {
      setError(e.message || 'Payment failed');
    } finally {
      setLoading(false);
    }
  };

  if (!open) return null;

  return (
    <div className="feature-modal active" onClick={onClose}>
      <div className="feature-modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 400 }}>
        <div className="feature-modal-header">
          <h3>Complete Payment</h3>
          <button className="close-feature-modal" onClick={onClose}>×</button>
        </div>
        <div style={{ padding: '1rem 1.5rem' }}>
          <p>Amount: <strong>₦{amount}</strong></p>
          <div className="form-group">
            <label>Payment Method</label>
            <select value={provider} onChange={(e) => setProvider(e.target.value)} className="auth-input">
              <option value="KPay">KPay</option>
              <option value="WaveMoney">Wave Money</option>
              <option value="Stripe">Stripe (Card)</option>
            </select>
          </div>
          {error && <p className="auth-error">{error}</p>}
          <button className="btn-primary" style={{ width: '100%' }} onClick={handlePay} disabled={loading}>
            {loading ? 'Processing...' : 'Pay Now'}
          </button>
          <p style={{ fontSize: '0.8rem', marginTop: 8, color: 'var(--text-muted)' }}>
            Mock payment for demo. Real integration connects to payment gateway.
          </p>
        </div>
      </div>
    </div>
  );
}
