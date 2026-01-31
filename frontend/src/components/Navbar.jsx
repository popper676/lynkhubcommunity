import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useState, useEffect } from 'react';
import { SubscriptionModal } from './SubscriptionModal';

export function Navbar() {
  const { user, wallet, logout } = useAuth();
  const navigate = useNavigate();
  const [theme, setTheme] = useState('light');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [signInOpen, setSignInOpen] = useState(false);
  const [signUpOpen, setSignUpOpen] = useState(false);
  const [subscriptionModalOpen, setSubscriptionModalOpen] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('theme') || 'light';
    setTheme(saved);
    document.documentElement.setAttribute('data-theme', saved);
  }, []);

  useEffect(() => {
    const close = () => { setSignInOpen(false); setSignUpOpen(false); };
    if (signInOpen || signUpOpen) {
      document.addEventListener('click', close);
      return () => document.removeEventListener('click', close);
    }
  }, [signInOpen, signUpOpen]);

  const toggleTheme = () => {
    const next = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    localStorage.setItem('theme', next);
    document.documentElement.setAttribute('data-theme', next);
  };

  return (
    <header className="navbar">
      <div className="nav-container">
        <Link to="/" className="logo">
          <div className="logo-icon">LH</div>
        </Link>
        <nav className="nav-menu">
          <Link to="/communities" className="nav-pill">Communities</Link>
          <Link to="/courses" className="nav-pill">Courses</Link>
          <Link to="/jobs" className="nav-pill">Jobs</Link>
          <Link to="/marketplace" className="nav-pill">Marketplace</Link>
          <Link to="/#features" className="nav-pill">Features</Link>
          <Link to="/about" className="nav-pill">About</Link>
        </nav>
        <div className="nav-actions">
          <Link to="/search" className="btn-icon btn-search" aria-label="Search">🔍</Link>
          <button className="btn-icon" onClick={toggleTheme} aria-label="Toggle theme">
            <span className="icon-sun">☀️</span><span className="icon-moon">🌙</span>
          </button>
          {user ? (
            <>
              <div className="notification-wrapper">
                <button className="btn-icon" id="notification-btn" onClick={() => setNotifOpen(!notifOpen)} aria-label="Notifications">
                  <span className="icon-bell">🔔</span>
                  <span className="notification-badge">3</span>
                </button>
                {notifOpen && (
                  <div className="notification-dropdown active">
                    <div className="notification-header">
                      <h3>Notifications</h3>
                      <button className="mark-read-btn" onClick={() => setNotifOpen(false)}>Mark all read</button>
                    </div>
                    <div className="notification-list">
                      <div className="notification-item unread">
                        <div className="notif-icon">🎉</div>
                        <div className="notif-content">
                          <p>Welcome to Lynk Hub!</p>
                          <span className="notif-time">Just now</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
              {wallet?.balance != null && (
                <span className="wallet-badge" style={{ marginRight: 8 }}>💰 {wallet.balance}</span>
              )}
              {user?.role === 'COMMUNITY_OWNER' ? (
                <Link to="/dashboard" className="btn-primary">Dashboard</Link>
              ) : (
                <button type="button" className="btn-primary" style={{ background: 'var(--color-primary)' }} onClick={() => setSubscriptionModalOpen(true)}>Start Teaching</button>
              )}
              <Link to="/profile" className="btn-primary active">Profile</Link>
              <button className="btn-primary" onClick={() => { logout(); navigate('/'); }} style={{ marginLeft: 8 }}>Logout</button>
            </>
          ) : (
            <div className="nav-auth-buttons">
              <div className="nav-auth-dropdown" onClick={(e) => e.stopPropagation()}>
                <button className="btn-auth-nav" onClick={() => { setSignUpOpen(false); setSignInOpen(!signInOpen); }}>Sign In ▾</button>
                {signInOpen && (
                  <div className="nav-auth-menu">
                    <Link to="/login?as=learner" onClick={() => setSignInOpen(false)}>📚 Learner Sign In</Link>
                    <Link to="/login?as=creator" onClick={() => setSignInOpen(false)}>🎨 Creator Sign In</Link>
                  </div>
                )}
              </div>
              <div className="nav-auth-dropdown" onClick={(e) => e.stopPropagation()}>
                <button className="btn-auth-nav btn-primary" onClick={() => { setSignInOpen(false); setSignUpOpen(!signUpOpen); }}>Sign Up ▾</button>
                {signUpOpen && (
                  <div className="nav-auth-menu">
                    <Link to="/register?role=learner" onClick={() => setSignUpOpen(false)}>📚 Learner Sign Up</Link>
                    <Link to="/register?role=creator" onClick={() => setSignUpOpen(false)}>🎨 Creator Sign Up</Link>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
        <button className="mobile-menu-btn" onClick={() => setMobileMenuOpen(!mobileMenuOpen)} aria-label="Menu">
          <span></span><span></span><span></span>
        </button>
      </div>
      <SubscriptionModal open={subscriptionModalOpen} onClose={() => setSubscriptionModalOpen(false)} onSuccess={() => navigate('/dashboard')} />
      {mobileMenuOpen && (
        <div className="mobile-menu active">
          <nav className="mobile-nav">
            <Link to="/search" onClick={() => setMobileMenuOpen(false)}>🔍 Search</Link>
            <Link to="/communities" onClick={() => setMobileMenuOpen(false)}>Communities</Link>
            <Link to="/courses" onClick={() => setMobileMenuOpen(false)}>Courses</Link>
            <Link to="/jobs" onClick={() => setMobileMenuOpen(false)}>Jobs</Link>
            <Link to="/marketplace" onClick={() => setMobileMenuOpen(false)}>Marketplace</Link>
            <Link to="/#features" onClick={() => setMobileMenuOpen(false)}>Features</Link>
            <Link to="/about" onClick={() => setMobileMenuOpen(false)}>About</Link>
            {user ? (
              <>
                {user.role === 'COMMUNITY_OWNER' ? (
                  <Link to="/dashboard" className="btn-primary mobile-cta" onClick={() => setMobileMenuOpen(false)}>Dashboard</Link>
                ) : (
                  <button type="button" className="btn-primary mobile-cta" onClick={() => { setSubscriptionModalOpen(true); setMobileMenuOpen(false); }}>Start Teaching</button>
                )}
                <Link to="/profile" className="btn-primary mobile-cta" onClick={() => setMobileMenuOpen(false)}>Profile</Link>
              </>
            ) : (
              <div className="mobile-auth-buttons">
                <Link to="/login?as=learner" className="btn-mobile-auth" onClick={() => setMobileMenuOpen(false)}>Learner Sign In</Link>
                <Link to="/login?as=creator" className="btn-mobile-auth" onClick={() => setMobileMenuOpen(false)}>Creator Sign In</Link>
                <Link to="/register?role=learner" className="btn-mobile-auth btn-primary" onClick={() => setMobileMenuOpen(false)}>Learner Sign Up</Link>
                <Link to="/register?role=creator" className="btn-mobile-auth btn-primary" onClick={() => setMobileMenuOpen(false)}>Creator Sign Up</Link>
              </div>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
