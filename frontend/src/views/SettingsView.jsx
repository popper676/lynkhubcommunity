import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { authApi } from '../api/client';
import { SubscriptionModal } from '../components/SubscriptionModal';

export function SettingsView() {
  const { user, loadUser } = useAuth();
  const [switching, setSwitching] = useState(false);
  const [message, setMessage] = useState('');
  const [subscriptionModalOpen, setSubscriptionModalOpen] = useState(false);

  const handleSwitchToCreator = async () => {
    if (!user || user.role === 'COMMUNITY_OWNER') return;
    setSwitching(true);
    setMessage('');
        try {
      const data = await authApi.switchToCreator();
      localStorage.setItem('user_role', 'COMMUNITY_OWNER');
      await loadUser();
      setMessage(data?.message || 'You are now a Creator! Redirecting...');
      setTimeout(() => window.location.replace('/dashboard'), 1500);
    } catch (e) {
      setMessage(e?.message || 'Failed to switch role.');
    } finally {
      setSwitching(false);
    }
  };

  if (!user) {
    return (
      <div className="container" style={{ paddingTop: 120, textAlign: 'center' }}>
        <p>Please log in to access settings.</p>
        <Link to="/login" className="btn-primary">Log In</Link>
      </div>
    );
  }

  const isCreator = user.role === 'COMMUNITY_OWNER';

  return (
    <div className="container" style={{ paddingTop: 100, maxWidth: 600 }}>
      <h1>Settings</h1>
      <div className="settings-card" style={{ background: 'var(--bg-card)', padding: 24, borderRadius: 12, marginTop: 24 }}>
        <h2 style={{ marginTop: 0 }}>Account</h2>
        <p style={{ color: 'var(--text-secondary)' }}>Current role: <strong>{isCreator ? 'Creator' : 'Learner'}</strong></p>

        {!isCreator && (
          <div style={{ marginTop: 24 }}>
            <h3>Become a Creator</h3>
            <p style={{ color: 'var(--text-secondary)', marginBottom: 16 }}>
              Subscribe to create and manage Communities and Courses. Monthly $15 or Yearly $120 (save $60).
            </p>
            <button
              className="btn-primary"
              style={{ marginRight: 8 }}
              onClick={() => setSubscriptionModalOpen(true)}
            >
              Subscribe — $15/mo
            </button>
            <button
              className="btn-primary"
              style={{ background: 'var(--bg-card)', color: 'var(--text-primary)', border: '1px solid var(--border-color)' }}
              onClick={handleSwitchToCreator}
              disabled={switching}
            >
              {switching ? 'Switching...' : 'Try Free (Demo)'}
            </button>
          </div>
        )}

        {isCreator && (
          <p style={{ color: 'var(--text-muted)', marginTop: 16 }}>
            You have full Creator access. <Link to="/dashboard">Go to Dashboard</Link>
          </p>
        )}

        {message && (
          <p style={{ marginTop: 16, color: message.includes('Failed') ? 'var(--color-orange)' : 'var(--color-primary)' }}>
            {message}
          </p>
        )}
      </div>
      <p style={{ marginTop: 24 }}>
        <Link to="/profile">← Back to Profile</Link>
      </p>
      <SubscriptionModal
        open={subscriptionModalOpen}
        onClose={() => setSubscriptionModalOpen(false)}
        onSuccess={() => window.location.replace('/dashboard')}
      />
    </div>
  );
}
