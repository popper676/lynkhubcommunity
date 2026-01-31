import { useState, useEffect } from 'react';
import { challengesApi } from '../api/client';
import { ChallengeCard } from '../components/ChallengeCard';

export function ChallengesView() {
  const [challenges, setChallenges] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    challengesApi.list().then((data) => {
      setChallenges(Array.isArray(data) ? data : data.results || []);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  return (
    <section style={{ paddingTop: 100, paddingBottom: 60 }}>
      <div className="container">
        <h2 className="section-title">Challenges</h2>
        <p className="section-subtitle">Timed coding and design contests</p>
        {loading ? <p>Loading...</p> : (
          <div className="communities-grid" style={{ marginTop: 24 }}>
            {challenges.length === 0 && <p>No challenges yet.</p>}
            {challenges.map((c) => (
              <ChallengeCard key={c.id} challenge={c} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
