import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { courseApi } from '../api/client';

export function CourseEditView() {
  const { id } = useParams();
  const { user } = useAuth();
  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [newModule, setNewModule] = useState('');
  const [newLesson, setNewLesson] = useState({});
  const [newVideo, setNewVideo] = useState({});

  useEffect(() => {
    if (id) courseApi.get(id).then(setCourse).catch(() => setCourse(null)).finally(() => setLoading(false));
  }, [id]);

  const refresh = () => id && courseApi.get(id).then(setCourse);

  const isCreator = course && user?.id === (course.creator?.id ?? course.creator);
  if (!isCreator && course) {
    return (
      <div className="container" style={{ paddingTop: 100 }}>
        <p>You can only edit your own courses.</p>
        <Link to="/dashboard">← Back to Dashboard</Link>
      </div>
    );
  }

  const handleAddModule = async (e) => {
    e.preventDefault();
    if (!newModule.trim() || saving) return;
    setSaving(true);
    setMessage('');
    try {
      await courseApi.addModule(id, newModule.trim());
      setNewModule('');
      refresh();
      setMessage('Module added');
    } catch (err) {
      setMessage(err?.error || err?.message || 'Failed');
    } finally {
      setSaving(false);
    }
  };

  const handleAddLesson = async (modId, e) => {
    e.preventDefault();
    const title = (newLesson[modId] || '').trim();
    if (!title || saving) return;
    setSaving(true);
    setMessage('');
    try {
      await courseApi.addLesson(id, modId, title);
      setNewLesson((p) => ({ ...p, [modId]: '' }));
      refresh();
      setMessage('Lesson added');
    } catch (err) {
      setMessage(err?.error || err?.message || 'Failed');
    } finally {
      setSaving(false);
    }
  };

  const handleAddDoc = async (modId, lesId, file) => {
    if (!file || saving) return;
    setSaving(true);
    setMessage('');
    try {
      await courseApi.addLessonDocument(id, modId, lesId, file, file.name);
      refresh();
      setMessage('Document added');
    } catch (err) {
      setMessage(err?.error || err?.message || 'Failed');
    } finally {
      setSaving(false);
    }
  };

  const handleAddVideo = async (modId, lesId, e) => {
    e.preventDefault();
    const data = newVideo[`${modId}-${lesId}`] || {};
    const url = (data.url || '').trim();
    if (!url || saving) return;
    setSaving(true);
    setMessage('');
    try {
      await courseApi.addLessonVideo(id, modId, lesId, { video_url: url, title: data.title || '' });
      setNewVideo((p) => ({ ...p, [`${modId}-${lesId}`]: {} }));
      refresh();
      setMessage('Video added');
    } catch (err) {
      setMessage(err?.error || err?.message || 'Failed');
    } finally {
      setSaving(false);
    }
  };

  if (loading || !course) {
    return <div className="container" style={{ paddingTop: 100 }}>Loading...</div>;
  }

  return (
    <div className="container" style={{ paddingTop: 100, maxWidth: 800 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <h1>Edit: {course.title}</h1>
        <Link to="/dashboard" className="btn-primary">← Dashboard</Link>
      </div>
      {message && <p style={{ color: message.includes('Failed') ? 'var(--color-orange)' : 'var(--color-primary)' }}>{message}</p>}

      <div style={{ background: 'var(--bg-card)', padding: 24, borderRadius: 12, marginBottom: 24 }}>
        <h3>Add Module</h3>
        <form onSubmit={handleAddModule} style={{ display: 'flex', gap: 8, marginTop: 12 }}>
          <input
            type="text"
            placeholder="Module title (e.g. Introduction)"
            value={newModule}
            onChange={(e) => setNewModule(e.target.value)}
            className="auth-input"
            style={{ flex: 1 }}
          />
          <button type="submit" className="btn-primary" disabled={saving}>Add</button>
        </form>
      </div>

      {course.modules?.map((mod) => (
        <div key={mod.id} style={{ background: 'var(--bg-card)', padding: 24, borderRadius: 12, marginBottom: 24 }}>
          <h4>{mod.title}</h4>
          <form onSubmit={(e) => handleAddLesson(mod.id, e)} style={{ display: 'flex', gap: 8, marginTop: 12 }}>
            <input
              type="text"
              placeholder="Lesson title"
              value={newLesson[mod.id] || ''}
              onChange={(e) => setNewLesson((p) => ({ ...p, [mod.id]: e.target.value }))}
              className="auth-input"
              style={{ flex: 1 }}
            />
            <button type="submit" className="btn-primary" disabled={saving}>Add Lesson</button>
          </form>
          {mod.lessons?.map((les) => (
            <div key={les.id} style={{ marginTop: 16, paddingLeft: 16, borderLeft: '3px solid var(--border-color)' }}>
              <strong>{les.title}</strong>
              {les.videos?.length > 0 && <span style={{ color: 'var(--text-muted)', marginLeft: 8 }}>({les.videos.length} video)</span>}
              {les.documents?.length > 0 && <span style={{ color: 'var(--text-muted)', marginLeft: 8 }}>({les.documents.length} doc)</span>}
              <form onSubmit={(e) => handleAddVideo(mod.id, les.id, e)} style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
                <input type="url" placeholder="Video URL (YouTube/Vimeo)" value={newVideo[`${mod.id}-${les.id}`]?.url || ''} onChange={(e) => setNewVideo((p) => ({ ...p, [`${mod.id}-${les.id}`]: { ...p[`${mod.id}-${les.id}`], url: e.target.value } }))} className="auth-input" style={{ flex: 1, minWidth: 200 }} />
                <button type="submit" className="btn-primary" disabled={saving}>Add Video</button>
              </form>
              <form onSubmit={(e) => { e.preventDefault(); const inp = e.target.querySelector('input[type="file"]'); if (inp?.files?.[0]) handleAddDoc(mod.id, les.id, inp.files[0]); inp.value = ''; }} style={{ display: 'flex', gap: 8, marginTop: 6, flexWrap: 'wrap' }}>
                <input type="file" accept=".pdf,.doc,.docx" className="auth-input" style={{ flex: 1, minWidth: 120 }} />
                <button type="submit" className="btn-primary" disabled={saving}>Add PDF</button>
              </form>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
