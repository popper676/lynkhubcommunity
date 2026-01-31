import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { jobsApi, skillBadgesApi } from '../api/client';

export function JobsView() {
  const { user } = useAuth();
  const [jobs, setJobs] = useState([]);
  const [userBadges, setUserBadges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    jobsApi.list().then((data) => {
      setJobs(Array.isArray(data) ? data : []);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (user?.id) {
      skillBadgesApi.get(user.id).then((data) => {
        setUserBadges((data.skill_badges || []).map((b) => b.slug));
      });
    }
  }, [user?.id]);

  const hasRequiredBadges = (required) => {
    if (!required || !required.trim()) return true;
    const needed = required.split(',').map((s) => s.trim()).filter(Boolean);
    return needed.every((b) => userBadges.includes(b));
  };

  const handleApply = async (jobId) => {
    if (!user) {
      setError('Please login to apply');
      return;
    }
    const job = jobs.find((j) => j.id === jobId);
    if (job?.requiredSkillBadges && !hasRequiredBadges(job.requiredSkillBadges)) {
      setError(`Complete the required courses to earn: ${job.requiredSkillBadges}`);
      return;
    }
    setApplying(jobId);
    setError('');
    try {
      const profileLink = user.platform_profile_link || `${window.location.origin}/profile`;
      await jobsApi.apply(jobId, {
        applicantUserId: user.id,
        platformProfileLink: profileLink,
      });
      setError('');
    } catch (e) {
      setError(e.message || e.error || 'Application failed');
    } finally {
      setApplying(null);
    }
  };

  return (
    <section style={{ paddingTop: 100, paddingBottom: 60 }}>
      <div className="container">
        <h2 className="section-title">Skill-Verified Jobs</h2>
        <p className="section-subtitle">Apply using your in-app profile. Required skill badges must be earned from courses.</p>
        {error && <p style={{ color: 'var(--color-orange)' }}>{error}</p>}
        {loading ? <p>Loading...</p> : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 700 }}>
            {jobs.length === 0 && <p>No jobs posted yet.</p>}
            {jobs.map((j) => (
              <div key={j.id} className="stat-card" style={{ padding: 20 }}>
                <h3>{j.title}</h3>
                <p><strong>{j.company}</strong> • {j.location || 'Remote'}</p>
                <p>{j.description?.slice(0, 150)}...</p>
                {j.requiredSkillBadges && (
                  <div style={{ marginTop: 8 }}>
                    <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                      Required: {j.requiredSkillBadges}
                    </span>
                  </div>
                )}
                <button
                  className="btn-primary"
                  style={{ marginTop: 12 }}
                  onClick={() => handleApply(j.id)}
                  disabled={applying === j.id}
                >
                  {applying === j.id ? 'Applying...' : 'Apply with Profile'}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
