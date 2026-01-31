import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { communityApi } from '../api/client';
import { CommunityFeed } from '../components/CommunityFeed';

export function CommunitiesView() {
  const [communities, setCommunities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('browse');

  useEffect(() => {
    communityApi.list()
      .then((data) => setCommunities(Array.isArray(data) ? data : []))
      .catch(() => setCommunities([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <section className="communities" style={{ paddingTop: 100 }}>
      <div className="container">
        <div style={{ display: 'flex', gap: 16, marginBottom: 24 }}>
          <button className={`filter-btn ${tab === 'browse' ? 'active' : ''}`} onClick={() => setTab('browse')}>
            Browse Communities
          </button>
          <button className={`filter-btn ${tab === 'feed' ? 'active' : ''}`} onClick={() => setTab('feed')}>
            My Feed
          </button>
        </div>

        {tab === 'feed' && <CommunityFeed />}

        {tab === 'browse' && (
          <>
            <h2 className="section-title light">Discover Communities</h2>
            <p className="section-subtitle light">Industry-specific hubs: Tech, Creative, Business</p>
            {loading ? <p>Loading...</p> : (
              <div className="communities-grid">
                {communities.map((c) => (
                  <Link key={c.id} to={`/community/${c.slug}`} className="community-card" data-color="purple">
                    <div className="community-glow"></div>
                    <div className="community-content">
                      <div className="community-icon">{c.icon || '💻'}</div>
                      <h3 className="community-name">{c.name}</h3>
                      <p className="community-members"><span>{c.member_count || 0}</span> Members</p>
                      <p className="community-desc">{c.description?.slice(0, 60)}...</p>
                      <div className="community-tags">
                        <span className="tag">{c.category || 'TECH'}</span>
                        {c.entry_fee > 0 && <span className="tag">₦{c.entry_fee}</span>}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
