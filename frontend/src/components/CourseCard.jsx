import { Link } from 'react-router-dom';

export function CourseCard({ course }) {
  const price = parseFloat(course.price || 0);
  const isFree = price === 0;

  return (
    <div className="community-card" data-color="purple" style={{ cursor: 'pointer' }}>
      <Link to={`/courses/${course.id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
        <div className="community-content">
          <div className="community-icon">📚</div>
          <h3 className="community-name">{course.title}</h3>
          <p className="community-members">{course.creator?.display_name || 'Creator'}</p>
          <p className="community-desc">{course.description?.slice(0, 80)}...</p>
          <div style={{ marginTop: 8, fontWeight: 700 }}>
            {isFree ? 'FREE' : `₦${price}`}
          </div>
        </div>
      </Link>
    </div>
  );
}
