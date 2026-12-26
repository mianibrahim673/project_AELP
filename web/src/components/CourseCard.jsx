import { Star } from 'lucide-react';
import { priceText } from '../lib/format.js';
import StoredImage from './StoredImage.jsx';

// A published course in a list.
export default function CourseCard({ course }) {
  return (
    <li className="card course-card">
      <StoredImage className="cover" url={course.coverUrl} alt="" fallback={<span className="cover" />} />
      <h2>{course.title}</h2>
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
    </li>
  );
}
