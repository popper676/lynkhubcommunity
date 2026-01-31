import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { searchApi } from '../api/client';

export function SearchView() {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [results, setResults] = useState({ communities: [], events: [], members: [] });
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    if (!query.trim()) {
      setResults({ communities: [], events: [], members: [] });
      return;
    }
    const t = setTimeout(async () => {
      setSearching(true);
      try {
        const r = await searchApi.search(query, filter);
        setResults(r);
      } catch {
        setResults({ communities: [], events: [], members: [] });
      } finally {
        setSearching(false);
      }
    }, 300);
    return () => clearTimeout(t);
  }, [query, filter]);

  return (
    <>
      <section className="search-hero">
        <div className="container">
          <h1 className="search-title">Search Everything</h1>
          <p className="search-subtitle">Find communities, events, members, and resources</p>
          <div className="search-box-wrapper">
            <div className="search-box">
              <span className="search-icon">🔍</span>
              <input type="text" placeholder="Search communities, events, people..." value={query} onChange={(e) => setQuery(e.target.value)} />
            </div>
            <div className="search-filters">
              {['all', 'communities', 'events', 'members'].map((f) => (
                <button key={f} className={`filter-btn ${filter === f ? 'active' : ''}`} onClick={() => setFilter(f)}>
                  {f.charAt(0).toUpperCase() + f.slice(1)}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>
      <section className="search-results">
        <div className="container">
          {!query && (
            <div className="quick-suggestions">
              <h2>Popular Searches</h2>
              <div className="suggestion-tags">
                {['AI', 'Web Development', 'Startup', 'Design', 'Python', 'Career'].map((tag) => (
                  <button key={tag} className="suggestion-tag" onClick={() => setQuery(tag)}>{tag}</button>
                ))}
              </div>
            </div>
          )}
          {query && (
            <div className="results-container">
              <h2>{searching ? 'Searching...' : `${(results.communities?.length || 0) + (results.events?.length || 0) + (results.members?.length || 0)} results`}</h2>
              {results.communities?.length > 0 && (
                <div className="results-list">
                  {results.communities.map((c) => (
                    <Link key={c.id} to={`/community/${c.slug}`} className="search-result-item">
                      <div className="search-result-icon">💻</div>
                      <div className="search-result-info">
                        <div className="search-result-title">{c.name}</div>
                        <div className="search-result-meta">{c.member_count} members</div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
              {results.events?.length > 0 && (
                <div className="results-list">
                  {results.events.map((e) => (
                    <Link key={e.id} to={`/event/${e.id}`} className="search-result-item">
                      <div className="search-result-icon">📅</div>
                      <div className="search-result-info">
                        <div className="search-result-title">{e.title}</div>
                        <div className="search-result-meta">{e.start_time}</div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
