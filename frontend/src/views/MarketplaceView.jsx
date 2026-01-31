import { useState, useEffect } from 'react';
import { projectsApi } from '../api/client';

export function MarketplaceView() {
  const [projects, setProjects] = useState([]);

  useEffect(() => {
    projectsApi.list().then(setProjects).catch(() => setProjects([]));
  }, []);

  return (
    <section style={{ paddingTop: 100, paddingBottom: 60 }}>
      <div className="container">
        <h2 className="section-title">Project Marketplace</h2>
        <p className="section-subtitle">Source code for Java, Python, and more</p>
        <div className="communities-grid" style={{ marginTop: 24 }}>
          {projects.length === 0 && <p>No projects listed yet.</p>}
          {projects.map((p) => (
            <div key={p.id} className="community-card" data-color="blue">
              <div className="community-content">
                <div className="community-icon">📦</div>
                <h3 className="community-name">{p.title}</h3>
                <p className="community-desc">{p.description?.slice(0, 60)}...</p>
                <p><strong>₦{p.price}</strong> • {p.projectType || 'Code'}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
