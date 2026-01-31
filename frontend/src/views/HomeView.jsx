import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function HomeView() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const handleJoinCommunity = () => {
    if (user) {
      navigate('/communities');
    } else {
      navigate('/register?role=learner');
    }
  };

  return (
    <>
      <section className="hero" id="hero">
        <div className="hero-bg">
          <div className="blob blob-1"></div>
          <div className="blob blob-2"></div>
          <div className="blob blob-3"></div>
        </div>
        <div className="hero-content">
            <h1 className="hero-title"><span className="title-main">LYNK</span><span className="title-sub">HUB</span></h1>
          <p className="hero-tagline">Connect. Learn. Grow.</p>
          <p className="hero-description">မြန်မာလူငယ်တွေအတွက် ပထမဆုံး community platform။<br />ချိတ်ဆက်ပါ။ သင်ယူပါ။ အတူတကွ ကြီးပွားပါ။</p>
          <div className="hero-buttons">
            <button onClick={handleJoinCommunity} className="btn-hero btn-hero-primary"><span>Join Community</span></button>
            <Link to="/communities" className="btn-hero btn-hero-secondary">Explore</Link>
          </div>
          <div className="hero-stats">
            <div className="stat-item"><span className="stat-number">5000</span><span className="stat-label">Members</span></div>
            <div className="stat-divider"></div>
            <div className="stat-item"><span className="stat-number">50</span><span className="stat-label">Communities</span></div>
            <div className="stat-divider"></div>
            <div className="stat-item"><span className="stat-number">200</span><span className="stat-label">Events</span></div>
          </div>
        </div>
      </section>
      <section className="features" id="features">
        <div className="container">
          <h2 className="section-title">Empowering Myanmar Youth</h2>
          <p className="section-subtitle">Everything you need to build your future</p>
          <div className="features-grid">
            <div className="feature-card reveal feature-connect">
              <div className="feature-icon">🚀</div>
              <h3 className="feature-title">CONNECT</h3>
              <p className="feature-text">Like-minded လူငယ်တွေနဲ့ ချိတ်ဆက်ပါ။</p>
            </div>
            <div className="feature-card reveal feature-learn">
              <div className="feature-icon">💡</div>
              <h3 className="feature-title">LEARN</h3>
              <p className="feature-text">Expert-led workshops တွေ၊ online courses တွေနဲ့ သင်ယူပါ။</p>
            </div>
            <div className="feature-card reveal feature-grow">
              <div className="feature-icon">🌱</div>
              <h3 className="feature-title">GROW</h3>
              <p className="feature-text">Career opportunities တွေ၊ startup resources တွေနဲ့ ကြီးပွားပါ။</p>
            </div>
          </div>
        </div>
      </section>
      <section className="communities" id="communities">
        <div className="container">
          <h2 className="section-title light">Discover Communities</h2>
          <p className="section-subtitle light">Find your tribe, share your passion</p>
          <div className="communities-grid">
            <Link to="/community/tech-pioneers" className="community-card reveal" data-color="purple">
              <div className="community-glow"></div>
              <div className="community-content">
                <div className="community-icon">💻</div>
                <h3 className="community-name">Tech Pioneers Myanmar</h3>
                <p className="community-members"><span className="member-count">1.2K</span> Members</p>
                <p className="community-desc">Innovate & build the future with code.</p>
                <div className="community-tags"><span className="tag">Coding</span><span className="tag">AI</span><span className="tag">Startup</span></div>
              </div>
            </Link>
            <Link to="/community/creative-hub" className="community-card reveal" data-color="orange">
              <div className="community-glow"></div>
              <div className="community-content">
                <div className="community-icon">🎨</div>
                <h3 className="community-name">Creative Artists Hub</h3>
                <p className="community-members"><span className="member-count">850</span> Members</p>
                <p className="community-desc">Express, collaborate, and showcase art.</p>
                <div className="community-tags"><span className="tag">Design</span><span className="tag">Art</span></div>
              </div>
            </Link>
            <Link to="/community/startup-founders" className="community-card reveal" data-color="green">
              <div className="community-glow"></div>
              <div className="community-content">
                <div className="community-icon">🚀</div>
                <h3 className="community-name">Startup Founders</h3>
                <p className="community-members"><span className="member-count">500</span> Members</p>
                <p className="community-desc">Launch your vision, find co-founders.</p>
                <div className="community-tags"><span className="tag">Business</span><span className="tag">Pitch</span></div>
              </div>
            </Link>
            <Link to="/community/career-builders" className="community-card reveal" data-color="blue">
              <div className="community-glow"></div>
              <div className="community-content">
                <div className="community-icon">💼</div>
                <h3 className="community-name">Career Builders</h3>
                <p className="community-members"><span className="member-count">2.5K</span> Members</p>
                <p className="community-desc">Network, upskill, and land jobs.</p>
                <div className="community-tags"><span className="tag">Jobs</span><span className="tag">Resume</span></div>
              </div>
            </Link>
          </div>
          <div className="communities-cta"><Link to="/communities" className="btn-explore">Explore All Communities →</Link></div>
        </div>
      </section>
      <section className="events" id="events">
        <div className="container">
          <h2 className="section-title">Upcoming Events</h2>
          <p className="section-subtitle">Learn, network, and have fun</p>
          <div className="events-grid">
            <div className="event-card reveal">
              <div className="event-date"><span className="event-day">15</span><span className="event-month">FEB</span></div>
              <div className="event-info">
                <span className="event-type">Workshop</span>
                <h3 className="event-title">AI & Machine Learning Basics</h3>
                <p className="event-meta"><span>🕐 2:00 PM</span><span>📍 Online</span></p>
              </div>
              <Link to={user ? "/communities" : "/register"} className="event-btn">Register</Link>
            </div>
            <div className="event-card reveal">
              <div className="event-date"><span className="event-day">22</span><span className="event-month">FEB</span></div>
              <div className="event-info">
                <span className="event-type">Meetup</span>
                <h3 className="event-title">Yangon Youth Networking Night</h3>
                <p className="event-meta"><span>🕐 6:00 PM</span><span>📍 Yangon</span></p>
              </div>
              <Link to={user ? "/communities" : "/register"} className="event-btn">Register</Link>
            </div>
          </div>
        </div>
      </section>
      <section className="join" id="join">
        <div className="container">
          <div className="join-content">
            <h2 className="join-title">Ready to Join?</h2>
            <p className="join-subtitle">Be part of Myanmar's largest youth community</p>
            <Link to={user ? "/communities" : "/register"} className="btn-submit" style={{ display: 'inline-block', padding: '1rem 2rem', textDecoration: 'none', color: 'white', background: 'var(--color-primary)', borderRadius: 12 }}>Join the Movement 🚀</Link>
          </div>
        </div>
      </section>
    </>
  );
}
