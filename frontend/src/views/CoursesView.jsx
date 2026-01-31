import { useState, useEffect } from 'react';
import { courseApi } from '../api/client';
import { CourseCard } from '../components/CourseCard';

export function CoursesView() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    courseApi.list().then((data) => {
      const list = Array.isArray(data) ? data : data.results || [];
      setCourses(list.filter((c) => c.is_published !== false));
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  return (
    <section style={{ paddingTop: 100, paddingBottom: 60 }}>
      <div className="container">
        <h2 className="section-title">Course Marketplace</h2>
        <p className="section-subtitle">Video-based learning from experts</p>
        {loading ? <p>Loading...</p> : (
          <div className="communities-grid" style={{ marginTop: 24 }}>
            {courses.length === 0 && <p>No courses yet.</p>}
            {courses.map((c) => (
              <CourseCard key={c.id} course={c} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
