import { Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { priceText } from '../lib/format.js';
import StoredImage from './StoredImage.jsx';

// A published course in a list. A click anywhere on the card opens it.
// children: buttons below everything. They stay above the link of the card.
// base: the address of the list. search: its search, so the course page can go back to it.
export default function CourseCard({ course, base, search = '', children }) {
  return (
    <li className="card course-card">
      <StoredImage className="cover" url={course.coverUrl} alt="" fallback={<span className="cover" />} />
      <h3>
        <Link to={`${base}/${course.id}`} state={{ search }}>
          {course.title}
        </Link>
      </h3>
      <p className="muted small">{course.instructor}</p>
      <p className="muted small">
        {[course.category?.name, course.level].filter(Boolean).join(', ')}
      </p>
      <div className="course-card-foot">
        <span className="muted small course-rating">
          <Star size={16} aria-hidden="true" />
          {course.rating ?? 'No ratings yet'}
        </span>
        <strong>{priceText(course.price)}</strong>
      </div>
      {children && <div className="course-card-actions">{children}</div>}
    </li>
  );
}
