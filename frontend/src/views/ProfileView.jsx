import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function ProfileView() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('activity');

  const isCreator = user?.role === 'COMMUNITY_OWNER';
  const mockUser = user || {
    display_name: 'Aung Kyaw',
    handle: '@aungkyaw',
    bio: 'Software Engineer | Tech Enthusiast | Building cool stuff 🚀',
    role: 'MEMBER',
  };

  return (
    <>
      <section className="profile-hero">
        <div className="profile-cover"><div className="cover-gradient"></div></div>
        <div className="container">
          <div className="profile-header">
            <div className="profile-avatar-wrapper">
              <div className="profile-avatar">👨‍💻</div>
              <button className="edit-avatar-btn">📷</button>
            </div>
            <div className="profile-info">
              <div className="profile-name-row">
                <h1 className="profile-name">{mockUser.display_name}</h1>
                <span className="verified-badge">✓ Verified</span>
              </div>
              <p className="profile-handle">{mockUser.handle}</p>
              <p className="profile-bio">{mockUser.bio}</p>
              <div className="profile-location">
                <span>📍 Yangon, Myanmar</span>
                <span>🔗 github.com/aungkyaw</span>
                <span>📅 Joined Jan 2025</span>
              </div>
            </div>
            <div className="profile-actions">
              <button className="btn-edit-profile">Edit Profile</button>
              <Link to="/settings" className="btn-dashboard" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', height: 40, padding: '0 1.5rem', background: 'var(--nav-bg)', color: 'var(--text-primary)', border: '1px solid var(--border-color)', borderRadius: 8, fontWeight: 600, textDecoration: 'none', fontSize: '0.9rem' }}>⚙️ Settings</Link>
              {isCreator ? (
                <Link to="/dashboard" className="btn-dashboard" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', height: 40, padding: '0 1.5rem', background: 'var(--color-primary)', color: 'white', border: 'none', borderRadius: 8, fontWeight: 600, textDecoration: 'none', fontSize: '0.9rem' }}>📊 Creator Dashboard</Link>
              ) : (
                <Link to="/settings" className="btn-dashboard" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', height: 40, padding: '0 1.5rem', background: 'var(--color-primary)', color: 'white', border: 'none', borderRadius: 8, fontWeight: 600, textDecoration: 'none', fontSize: '0.9rem' }}>🎨 Upgrade to Creator</Link>
              )}
            </div>
          </div>
          <div className="profile-stats">
            <div className="profile-stat"><span className="stat-number">4</span><span className="stat-label">Communities</span></div>
            <div className="profile-stat"><span className="stat-number">12</span><span className="stat-label">Events Attended</span></div>
            <div className="profile-stat"><span className="stat-number">156</span><span className="stat-label">Connections</span></div>
            <div className="profile-stat"><span className="stat-number">23</span><span className="stat-label">Posts</span></div>
          </div>
        </div>
      </section>
      <section className="profile-content">
        <div className="container">
          <div className="profile-layout">
            <div className="profile-main">
              <div className="profile-tabs">
                {['activity', 'communities', 'events', 'achievements'].map((tab) => (
                  <button key={tab} className={`tab-btn ${activeTab === tab ? 'active' : ''}`} onClick={() => setActiveTab(tab)}>
                    {tab.charAt(0).toUpperCase() + tab.slice(1)}
                  </button>
                ))}
              </div>
              {activeTab === 'activity' && (
                <div className="tab-content active">
                  <div className="activity-feed">
                    <div className="activity-item">
                      <div className="activity-icon">💬</div>
                      <div className="activity-content">
                        <p><strong>Posted</strong> in Tech Pioneers Myanmar</p>
                        <span className="activity-time">2 hours ago</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
              {activeTab === 'communities' && (
                <div className="tab-content active">
                  <div className="my-communities-grid">
                    <Link to="/community/tech-pioneers" className="my-community-card">
                      <div className="my-community-icon">💻</div>
                      <div className="my-community-info">
                        <h4>Tech Pioneers Myanmar</h4>
                        <p>1.2K members</p>
                        <span className="role-badge member">Member</span>
                      </div>
                    </Link>
                  </div>
                </div>
              )}
            </div>
            <aside className="profile-sidebar">
              <div className="sidebar-card">
                <h3>Skills</h3>
                <div className="skills-list">
                  <span className="skill-tag">JavaScript</span>
                  <span className="skill-tag">Python</span>
                  <span className="skill-tag">React</span>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </>
  );
}
