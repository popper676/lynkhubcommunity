import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function LoginView() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const asParam = searchParams.get('as'); // member | creator
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await login(email, password);
      const role = data?.role;
      if (asParam === 'creator') {
        navigate('/dashboard');
      } else if (asParam === 'member' || asParam === 'learner') {
        navigate('/communities');
      } else {
        navigate(role === 'COMMUNITY_OWNER' ? '/dashboard' : '/communities');
      }
    } catch (err) {
      setError(err.message || 'Login failed. Check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Link to="/" className="home-link">← Back to Home</Link>
      <div className="auth-container">
        <div className="auth-bg">
          <div className="auth-blob blob-one"></div>
          <div className="auth-blob blob-two"></div>
        </div>
        <div className="auth-card">
          <div className="auth-header">
            <div className="auth-logo">LH</div>
            <h1 className="auth-title">Welcome to Lynk Hub</h1>
            <p className="auth-subtitle">
              {asParam === 'creator' ? 'Creator sign in — manage your communities & courses' : 'Learner sign in — join communities, take courses, apply for jobs'}
            </p>
          </div>
          <form className="auth-form" onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="email">Email Address</label>
              <div className="auth-input-wrapper">
                <span className="input-icon">✉️</span>
                <input
                  type="email"
                  id="email"
                  className="auth-input"
                  placeholder="name@example.com"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>
            <div className="form-group">
              <label htmlFor="password">Password</label>
              <div className="auth-input-wrapper">
                <span className="input-icon">🔒</span>
                <input
                  type="password"
                  id="password"
                  className="auth-input"
                  placeholder="••••••••"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            </div>
            {error && <p className="auth-error">{error}</p>}
            <button type="submit" className="btn-auth" disabled={loading}>
              {loading ? 'Logging in...' : 'Log In'}
            </button>
          </form>
          <div className="auth-footer">
            <div className="auth-footer-links">
              <Link to="/register?role=learner" className="auth-link">Learner Sign Up</Link>
              <span className="auth-sep">|</span>
              <Link to="/register?role=creator" className="auth-link">Creator Sign Up</Link>
            </div>
            <p style={{ marginTop: 8 }}>Don't have an account? <Link to="/register" className="auth-link">Sign Up</Link></p>
          </div>
        </div>
      </div>
    </>
  );
}
