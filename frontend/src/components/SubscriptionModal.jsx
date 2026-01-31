import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { purchaseApi } from '../api/client';
import { authApi } from '../api/client';

/**
 * LynkHub Creator Subscription Modal
 * Monthly: $15/mo | Yearly: $120/yr ($10/mo)
 */
export function SubscriptionModal({ open, onClose, onSuccess }) {
  const { user, loadUser } = useAuth();
  const [tier, setTier] = useState('MONTHLY');
  const [provider, setProvider] = useState('Stripe');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const tiers = [
    { id: 'MONTHLY', price: 15, label: 'Monthly', sublabel: '$15/month' },
    { id: 'YEARLY', price: 120, label: 'Yearly', sublabel: '$120/year — Save $60 ($10/mo)' },
  ];

  const handleSubscribe = async () => {
    if (!user) return;
    setLoading(true);
    setError('');
    try {
      const result = await purchaseApi.subscribeCreator({
        userId: user.id,
        tier,
        paymentProvider: provider,
        region: 'GLOBAL',
      });
      const txId = result?.transactionId ?? result?.transaction_id;
      if (!txId) throw new Error('No transaction ID received');

      await authApi.verifyCreatorSubscription(txId);
      await loadUser();
      onSuccess?.();
      onClose();
    } catch (e) {
      setError(e?.error || e?.message || 'Subscription failed');
    } finally {
      setLoading(false);
    }
  };

  if (!open) return null;

  const selectedTier = tiers.find((t) => t.id === tier);
  const amount = selectedTier?.price ?? 15;

  return (
    <div className="feature-modal active" onClick={onClose}>
      <div className="subscription-modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="feature-modal-header">
          <h3>Become a LynkHub Creator</h3>
          <button className="close-feature-modal" onClick={onClose}>×</button>
        </div>
        <div className="subscription-modal-body">
          <p style={{ color: 'var(--text-secondary)', marginBottom: 20 }}>
            Unlock content creation: courses, communities, and monetization.
          </p>
          <div className="subscription-tiers">
            {tiers.map((t) => (
              <button
                key={t.id}
                type="button"
                className={`subscription-tier ${tier === t.id ? 'active' : ''}`}
                onClick={() => setTier(t.id)}
              >
                <span className="tier-label">{t.label}</span>
                <span className="tier-price">${t.price}</span>
                <span className="tier-sublabel">{t.sublabel}</span>
              </button>
            ))}
          </div>
          <div className="form-group" style={{ marginTop: 16 }}>
            <label>Payment Method</label>
            <select value={provider} onChange={(e) => setProvider(e.target.value)} className="auth-input">
              <option value="Stripe">Stripe (Card)</option>
              <option value="KPay">KPay</option>
              <option value="WaveMoney">Wave Money</option>
            </select>
          </div>
          {error && <p className="auth-error">{error}</p>}
          <button
            className="btn-primary"
            style={{ width: '100%', marginTop: 16 }}
            onClick={handleSubscribe}
            disabled={loading}
          >
            {loading ? 'Processing...' : `Subscribe — $${amount}`}
          </button>
          <p style={{ fontSize: '0.8rem', marginTop: 12, color: 'var(--text-muted)' }}>
            Mock payment. Real integration connects to payment gateway.
          </p>
        </div>
      </div>
    </div>
  );
}
