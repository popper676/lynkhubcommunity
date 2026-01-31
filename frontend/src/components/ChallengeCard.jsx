import { Link } from 'react-router-dom';

export function ChallengeCard({ challenge }) {
  const start = new Date(challenge.start_date);
  const end = new Date(challenge.end_date);
  const isActive = new Date() >= start && new Date() <= end;

  return (
    <div className="community-card" data-color="green" style={{ cursor: 'pointer' }}>
      <Link to={`/challenges/${challenge.id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
        <div className="community-content">
          <div className="community-icon">🎯</div>
          <h3 className="community-name">{challenge.title}</h3>
          <p className="community-desc">{challenge.description?.slice(0, 80)}...</p>
          <span className="tag" style={{ background: isActive ? '#10b981' : '#64748b', color: 'white' }}>
            {isActive ? 'Active' : 'Ended'}
          </span>
          <p style={{ fontSize: '0.85rem', marginTop: 4 }}>
            {start.toLocaleDateString()} - {end.toLocaleDateString()}
          </p>
        </div>
      </Link>
    </div>
  );
}
