import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { courseApi } from '../api/client';
import { PaymentModal } from '../components/PaymentModal';

function embedVideoUrl(url) {
  if (!url) return url;
  if (url.includes('youtube.com/watch?v=')) {
    const m = url.match(/[?&]v=([^&]+)/);
    return m ? `https://www.youtube.com/embed/${m[1]}` : url;
  }
  if (url.includes('youtu.be/')) {
    const m = url.match(/youtu\.be\/([^?]+)/);
    return m ? `https://www.youtube.com/embed/${m[1]}` : url;
  }
  if (url.includes('vimeo.com/')) {
    const m = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
    return m ? `https://player.vimeo.com/video/${m[1]}` : url;
  }
  return url;
}

export function CourseDetailView() {
  const { id } = useParams();
  const { user } = useAuth();
  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [purchasing, setPurchasing] = useState(false);
  const [error, setError] = useState('');
  const [paymentModal, setPaymentModal] = useState(false);
  const [playingVideo, setPlayingVideo] = useState(null);

  useEffect(() => {
    if (id) {
      courseApi.get(id).then(setCourse).catch(() => setCourse(null)).finally(() => setLoading(false));
    }
  }, [id]);

  const handlePurchase = async () => {
    if (!user) {
      setError('Please login to purchase');
      return;
    }
    const amount = parseFloat(course?.price || 0);
    if (amount === 0) {
      setPurchasing(true);
      setError('');
      try {
        await courseApi.enroll(id, null);
        setError('');
      } catch (e) {
        setError(e.message || 'Enroll failed');
      } finally {
        setPurchasing(false);
      }
      return;
    }
    setPaymentModal(true);
  };

  const handlePaymentSuccess = async (transactionId) => {
    if (transactionId == null || transactionId === '') {
      setError('Transaction ID is required. Payment may have failed.');
      return;
    }
    setPurchasing(true);
    setError('');
    try {
      await courseApi.enroll(id, transactionId);
      setPaymentModal(false);
      setError('');
    } catch (e) {
      setError(e?.error || e?.message || 'Enroll failed');
    } finally {
      setPurchasing(false);
    }
  };

  if (loading) return <div className="container" style={{ paddingTop: 100 }}>Loading...</div>;
  if (!course) return <div className="container" style={{ paddingTop: 100 }}>Course not found</div>;

  const price = parseFloat(course.price || 0);
  const isFree = price === 0;
  const isEnrolled = !!course.is_enrolled;
  const isCreator = user?.role === 'COMMUNITY_OWNER' && (course.creator?.id ?? course.creator) === user?.id;

  return (
    <section style={{ paddingTop: 100, paddingBottom: 60 }}>
      <div className="container">
        <div style={{ maxWidth: 800 }}>
          <h1>{course.title}</h1>
          <p style={{ color: 'var(--text-secondary)' }}>by {course.creator?.display_name}</p>
          <p>{course.description}</p>
          <div style={{ marginTop: 24, display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
            {isCreator ? (
              <p style={{ color: 'var(--text-muted)' }}>Manage this course from your Creator Dashboard.</p>
            ) : isEnrolled ? (
              <span style={{ color: 'var(--color-primary)', fontWeight: 600 }}>✓ Enrolled — Access full content below</span>
            ) : (
              <button
                className="btn-primary"
                onClick={handlePurchase}
                disabled={purchasing}
              >
                {purchasing ? 'Processing...' : isFree ? 'Enroll Free' : `Purchase - ₦${price}`}
              </button>
            )}
            {error && <span style={{ color: 'var(--color-orange)' }}>{error}</span>}
          </div>
          {paymentModal && (
            <PaymentModal
              open
              onClose={() => setPaymentModal(false)}
              onSuccess={handlePaymentSuccess}
              type="course"
              amount={course.price}
              courseId={course.id}
              creatorId={course.creator?.id ?? course.creator}
            />
          )}

          {/* Course content - full access when enrolled or free */}
          {(course.modules?.length > 0 || course.videos?.length > 0) && (
            <div style={{ marginTop: 32 }}>
              <h3>Course Content</h3>
              {course.modules?.length > 0 ? (
                course.modules.map((mod, mi) => (
                  <div key={mod.id} style={{ marginBottom: 24, background: 'var(--bg-card)', borderRadius: 12, padding: 20 }}>
                    <h4 style={{ marginBottom: 12 }}>{mod.order + 1}. {mod.title}</h4>
                    {mod.lessons?.map((les, li) => (
                      <div key={les.id} style={{ padding: '12px 16px', marginLeft: 0, marginBottom: 8, borderBottom: '1px solid var(--border-color)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                          <strong>{les.order + 1}. {les.title}</strong>
                          {les.videos?.length > 0 && (
                            <>
                              <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                                • {les.videos[0]?.duration_seconds ? Math.floor(les.videos[0].duration_seconds / 60) : 0} min
                              </span>
                              {isEnrolled || isFree ? (
                                <button
                                  type="button"
                                  className="btn-primary"
                                  style={{ padding: '4px 12px', fontSize: '0.85rem' }}
                                  onClick={() => setPlayingVideo(playingVideo === `${les.id}-0` ? null : `${les.id}-0`)}
                                >
                                  {playingVideo === `${les.id}-0` ? 'Hide Video' : '▶ Watch'}
                                </button>
                              ) : null}
                            </>
                          )}
                        </div>
                        {isEnrolled || isFree ? (
                          playingVideo === `${les.id}-0` && les.videos?.[0]?.video_url && (
                            <div style={{ marginTop: 12 }}>
                              <iframe
                                title={les.videos[0].title}
                                src={embedVideoUrl(les.videos[0].video_url)}
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                allowFullScreen
                                style={{ width: '100%', aspectRatio: '16/9', borderRadius: 8, border: 'none' }}
                              />
                            </div>
                          )
                        ) : null}
                      </div>
                    ))}
                  </div>
                ))
              ) : (
                course.videos?.map((v, i) => (
                  <div key={v.id} style={{ padding: 12, borderBottom: '1px solid var(--border-color)' }}>
                    {i + 1}. {v.title} ({Math.floor(v.duration_seconds / 60)} min)
                    {(isEnrolled || isFree) && v.video_url && (
                      <div style={{ marginTop: 12 }}>
                        <iframe
                          title={v.title}
                          src={embedVideoUrl(v.video_url)}
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                          style={{ width: '100%', aspectRatio: '16/9', borderRadius: 8, border: 'none' }}
                        />
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
