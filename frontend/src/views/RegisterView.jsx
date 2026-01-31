import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_MIN = 8;
const PASSWORD_STRONG = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/;

function validateEmail(email) {
  if (!email) return 'Email is required';
  if (!EMAIL_REGEX.test(email)) return 'Please enter a valid email address';
  return '';
}

function validatePassword(pwd) {
  if (!pwd) return 'Password is required';
  if (pwd.length < PASSWORD_MIN) return `Password must be at least ${PASSWORD_MIN} characters`;
  if (!PASSWORD_STRONG.test(pwd)) return 'Use uppercase, lowercase, and numbers';
  return '';
}

export function RegisterView() {
  const { register, login } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const roleParam = searchParams.get('role');
  const initialRole = roleParam === 'creator' ? 'COMMUNITY_OWNER' : 'MEMBER';
  // role=learner or role=member both map to MEMBER
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    password: '',
    role: initialRole,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (roleParam === 'creator') setForm((f) => ({ ...f, role: 'COMMUNITY_OWNER' }));
    else if (roleParam === 'member' || roleParam === 'learner') setForm((f) => ({ ...f, role: 'MEMBER' }));
  }, [roleParam]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const emailErr = validateEmail(form.email);
    const pwdErr = validatePassword(form.password);
    if (emailErr || pwdErr) {
      setError(emailErr || pwdErr);
      return;
    }
    setLoading(true);
    try {
      await register(form);
      await login(form.email, form.password);
      const role = form.role;
      navigate(role === 'COMMUNITY_OWNER' ? '/dashboard' : '/communities');
    } catch (err) {
      setError(err?.message || err?.error || 'Registration failed. Try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Link to="/" className="home-link">← Back to Home</Link>
      <div className="auth-container">
        <div className="auth-bg">
          <div className="auth-blob blob-one" style={{ background: 'var(--color-orange)' }}></div>
          <div className="auth-blob blob-two" style={{ background: 'var(--color-pink)' }}></div>
        </div>
        <div className="auth-card">
          <div className="auth-header">
            <div className="auth-logo">LH</div>
            <h1 className="auth-title">Join Lynk Hub</h1>
            <p className="auth-subtitle">Connect, learn, and grow with Myanmar youth</p>
          </div>
          <form className="auth-form" onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Role</label>
              <div className="role-selector">
                <button
                  type="button"
                  className={`role-option ${form.role === 'MEMBER' ? 'active' : ''}`}
                  onClick={() => setForm({ ...form, role: 'MEMBER' })}
                >
                  📚 Learner
                </button>
                <button
                  type="button"
                  className={`role-option ${form.role === 'COMMUNITY_OWNER' ? 'active' : ''}`}
                  onClick={() => setForm({ ...form, role: 'COMMUNITY_OWNER' })}
                >
                  🎨 Creator
                </button>
              </div>
              <p className="form-hint">
                {form.role === 'MEMBER' ? 'Join as a Learner — take courses, join communities, apply for jobs' : 'Join as a Creator — build communities, publish courses, earn from members'}
              </p>
            </div>
            <div className="form-group">
              <label htmlFor="name">Full Name</label>
              <div className="auth-input-wrapper">
                <span className="input-icon">👤</span>
                <input
                  type="text"
                  id="name"
                  className="auth-input"
                  placeholder="Aung Kyaw"
                  required
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                />
              </div>
            </div>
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
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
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
                  placeholder="Min 8 chars, upper, lower, number"
                  required
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                />
              </div>
            </div>
            {error && <p className="auth-error">{error}</p>}
            <button type="submit" className="btn-auth" disabled={loading}>
              {loading ? 'Creating Account...' : 'Sign Up'}
            </button>
          </form>
          <div className="auth-footer">
            <div className="auth-footer-links">
              <Link to="/login?as=learner" className="auth-link">Learner Sign In</Link>
              <span className="auth-sep">|</span>
              <Link to="/login?as=creator" className="auth-link">Creator Sign In</Link>
            </div>
            <p style={{ marginTop: 8 }}>Already have an account? <Link to="/login" className="auth-link">Log In</Link></p>
          </div>
        </div>
      </div>
    </>
  );
}
