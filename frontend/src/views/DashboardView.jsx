import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { dashboardApi, communityApi, courseApi } from '../api/client';

export function DashboardView() {
  const { user, wallet, refreshWallet } = useAuth();
  const [activeSection, setActiveSection] = useState('overview');
  const [modalOpen, setModalOpen] = useState(null);
  const [myCommunities, setMyCommunities] = useState([]);
  const [myCourses, setMyCourses] = useState([]);
  const [stats, setStats] = useState({ total_members: 0, total_communities: 0, total_courses: 0 });
  const [loading, setLoading] = useState(true);
  const [formError, setFormError] = useState('');
  const [creating, setCreating] = useState(false);

  const [communityForm, setCommunityForm] = useState({ name: '', description: '', membership_fee: 0, category: 'TECH' });
  const [courseForm, setCourseForm] = useState({ title: '', description: '', price: 0 });

  const loadDashboard = useCallback(() => {
    if (user?.role !== 'COMMUNITY_OWNER') return;
    setLoading(true);
    dashboardApi.get()
      .then((data) => {
        setMyCommunities(data?.my_communities || []);
        setMyCourses(data?.my_courses || []);
        setStats(data?.stats || { total_members: 0, total_communities: 0, total_courses: 0 });
      })
      .catch(() => {
        setMyCommunities([]);
        setMyCourses([]);
        setStats({ total_members: 0, total_communities: 0, total_courses: 0 });
      })
      .finally(() => setLoading(false));
    refreshWallet?.();
  }, [user?.role, refreshWallet]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleCreateCommunity = async (e) => {
    e.preventDefault();
    setFormError('');
    setCreating(true);
    try {
      await communityApi.create({
        name: communityForm.name.trim(),
        description: communityForm.description.trim(),
        membership_fee: parseFloat(communityForm.membership_fee) || 0,
        category: communityForm.category,
        is_public: true,
        is_basic: true,
      });
      setModalOpen(null);
      setCommunityForm({ name: '', description: '', membership_fee: 0, category: 'TECH' });
      loadDashboard();
    } catch (err) {
      setFormError(err?.error || err?.message || err?.detail || 'Failed to create community');
    } finally {
      setCreating(false);
    }
  };

  const handleCreateCourse = async (e) => {
    e.preventDefault();
    setFormError('');
    setCreating(true);
    try {
      await courseApi.create({
        title: courseForm.title.trim(),
        description: courseForm.description.trim(),
        price: parseFloat(courseForm.price) || 0,
        is_published: false,
      });
      setModalOpen(null);
      setCourseForm({ title: '', description: '', price: 0 });
      loadDashboard();
    } catch (err) {
      setFormError(err?.error || err?.message || err?.detail || 'Failed to create course');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="dashboard-container">
      <aside className="dash-sidebar">
        <div className={`dash-nav-item ${activeSection === 'overview' ? 'active' : ''}`} onClick={() => setActiveSection('overview')}>
          <span className="icon">📊</span> Overview
        </div>
        <div className={`dash-nav-item ${activeSection === 'content' ? 'active' : ''}`} onClick={() => setActiveSection('content')}>
          <span className="icon">📦</span> My Content
        </div>
        <div className={`dash-nav-item ${activeSection === 'communities' ? 'active' : ''}`} onClick={() => setActiveSection('communities')}>
          <span className="icon">👥</span> My Communities
        </div>
        <div className={`dash-nav-item ${activeSection === 'courses' ? 'active' : ''}`} onClick={() => setActiveSection('courses')}>
          <span className="icon">📚</span> My Courses
        </div>
        <div className="dash-nav-item">
          <span className="icon">📨</span> Member Requests
        </div>
      </aside>
      <main className="dash-main">
        <div className="dash-header">
          <h1 className="dash-title">Creator Dashboard</h1>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn-primary" onClick={() => { setModalOpen('community'); setFormError(''); }}>+ Create Community</button>
            <button className="btn-primary" onClick={() => { setModalOpen('course'); setFormError(''); }}>+ Create Course</button>
          </div>
        </div>

        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-card-title">Total Earnings (90% share)</div>
            <div className="stat-card-value">₦{wallet?.totalEarnings ?? 0}</div>
            <div className="stat-trend">Available Balance: ₦{wallet?.balance ?? 0}</div>
          </div>
          <div className="stat-card">
            <div className="stat-card-title">My Communities</div>
            <div className="stat-card-value">{stats?.total_communities ?? myCommunities.length}</div>
            <div className="stat-trend">Managed by you</div>
          </div>
          <div className="stat-card">
            <div className="stat-card-title">My Courses</div>
            <div className="stat-card-value">{stats?.total_courses ?? myCourses.length}</div>
            <div className="stat-trend">Created by you</div>
          </div>
          <div className="stat-card">
            <div className="stat-card-title">Total Members</div>
            <div className="stat-card-value">{stats?.total_members ?? 0}</div>
            <div className="stat-trend">Across your communities</div>
          </div>
        </div>

        {(activeSection === 'overview' || activeSection === 'content' || activeSection === 'communities') && (
          <div className="data-table-container">
            <div className="table-header">
              <div className="table-title">My Communities</div>
            </div>
            {loading ? (
              <p>Loading...</p>
            ) : myCommunities.length === 0 ? (
              <div className="empty-state-card">
                <h3>Initial Setup</h3>
                <p>You haven't created any communities yet.</p>
                <button className="btn-primary" onClick={() => { setModalOpen('community'); setFormError(''); }}>Create Your First Community</button>
              </div>
            ) : (
              <table className="data-table">
                <thead>
                  <tr><th>Name</th><th>Category</th><th>Members</th><th>Fee</th><th>Action</th></tr>
                </thead>
                <tbody>
                  {myCommunities.map((c) => (
                    <tr key={c.id}>
                      <td>{c.name}</td>
                      <td>{c.category || '—'}</td>
                      <td>{c.member_count ?? 0}</td>
                      <td>₦{c.membership_fee ?? c.entry_fee ?? 0}</td>
                      <td><Link to={`/community/${c.slug}/dashboard`} className="action-btn">Manage</Link></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {(activeSection === 'overview' || activeSection === 'content' || activeSection === 'courses') && (
          <div className="data-table-container" style={{ marginTop: 24 }}>
            <div className="table-header">
              <div className="table-title">My Courses</div>
            </div>
            {loading ? (
              <p>Loading...</p>
            ) : myCourses.length === 0 ? (
              <div className="empty-state-card">
                <h3>Initial Setup</h3>
                <p>You haven't created any courses yet.</p>
                <button className="btn-primary" onClick={() => { setModalOpen('course'); setFormError(''); }}>Create Your First Course</button>
              </div>
            ) : (
              <table className="data-table">
                <thead>
                  <tr><th>Title</th><th>Price</th><th>Action</th></tr>
                </thead>
                <tbody>
                  {myCourses.map((c) => (
                    <tr key={c.id}>
                      <td>{c.title}</td>
                      <td>₦{c.price ?? 0}</td>
                      <td>
                        <Link to={`/courses/${c.id}`} className="action-btn">View</Link>
                        {' '}
                        <Link to={`/courses/${c.id}/edit`} className="action-btn">Edit</Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </main>

      {modalOpen === 'community' && (
        <div className="feature-modal active" onClick={() => setModalOpen(null)}>
          <div className="feature-modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="feature-modal-header">
              <h3>Create New Community</h3>
              <button className="close-feature-modal" onClick={() => setModalOpen(null)}>×</button>
            </div>
            <form onSubmit={handleCreateCommunity} style={{ padding: '0 1.5rem 1.5rem' }}>
              <div className="form-group"><label>Community Name</label><input type="text" placeholder="e.g. Yangon AI Enthusiasts" value={communityForm.name} onChange={(e) => setCommunityForm((p) => ({ ...p, name: e.target.value }))} required /></div>
              <div className="form-group"><label>Description</label><textarea rows="3" placeholder="What is this community about?" value={communityForm.description} onChange={(e) => setCommunityForm((p) => ({ ...p, description: e.target.value }))} required></textarea></div>
              <div className="form-group"><label>Category</label><select value={communityForm.category} onChange={(e) => setCommunityForm((p) => ({ ...p, category: e.target.value }))}><option value="TECH">Tech</option><option value="CREATIVE">Creative</option><option value="BUSINESS">Business</option></select></div>
              <div className="form-group"><label>Membership Fee (₦)</label><input type="number" min="0" step="1000" placeholder="0" value={communityForm.membership_fee} onChange={(e) => setCommunityForm((p) => ({ ...p, membership_fee: e.target.value }))} /></div>
              {formError && <p className="auth-error">{formError}</p>}
              <button type="submit" className="btn-primary" style={{ width: '100%' }} disabled={creating}>{creating ? 'Creating...' : 'Create Community'}</button>
            </form>
          </div>
        </div>
      )}

      {modalOpen === 'course' && (
        <div className="feature-modal active" onClick={() => setModalOpen(null)}>
          <div className="feature-modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="feature-modal-header">
              <h3>Create New Course</h3>
              <button className="close-feature-modal" onClick={() => setModalOpen(null)}>×</button>
            </div>
            <form onSubmit={handleCreateCourse} style={{ padding: '0 1.5rem 1.5rem' }}>
              <div className="form-group"><label>Course Title</label><input type="text" placeholder="e.g. Python for Beginners" value={courseForm.title} onChange={(e) => setCourseForm((p) => ({ ...p, title: e.target.value }))} required /></div>
              <div className="form-group"><label>Description</label><textarea rows="3" placeholder="What will learners gain?" value={courseForm.description} onChange={(e) => setCourseForm((p) => ({ ...p, description: e.target.value }))} required></textarea></div>
              <div className="form-group"><label>Price (₦)</label><input type="number" min="0" step="1000" placeholder="0" value={courseForm.price} onChange={(e) => setCourseForm((p) => ({ ...p, price: e.target.value }))} /></div>
              {formError && <p className="auth-error">{formError}</p>}
              <button type="submit" className="btn-primary" style={{ width: '100%' }} disabled={creating}>{creating ? 'Creating...' : 'Create Course'}</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
