import { Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { priceText } from '../lib/format.js';
import Badge from './Badge.jsx';
import CourseImage from './CourseImage.jsx';
import ProgressLine from './ProgressLine.jsx';

// A published course in a list. A click anywhere on the card opens it.
// children: buttons below everything. They stay above the link of the card.
// progress: { done, total } of an enrolled student, or nothing.
// base: the address of the list. search: its search, so the course page can go back to it.
export default function CourseCard({ course, base, search = '', progress, children }) {
  const category = course.category?.name;
  return (
    <li className="card course-card">
      <CourseImage url={course.coverUrl} title={course.title} category={category} />
      <div className="course-card-text">
        <p className="card-tags">
          {category && <Badge tone="blue">{category}</Badge>}
          <Badge>{course.level}</Badge>
        </p>
        <h3>
          <Link to={`${base}/${course.id}`} state={{ search }} title={course.title}>
            {course.title}
          </Link>
        </h3>
        <p className="muted small">{course.instructor}</p>
        {progress ? (
          <div className="course-card-foot">
            <ProgressLine done={progress.done} total={progress.total} label={`Progress of ${course.title}`} />
          </div>
        ) : (
          <div className="course-card-foot">
            <strong>{priceText(course.price)}</strong>
            {course.rating && (
              <span className="small course-rating">
                <Star size={16} fill="currentColor" aria-hidden="true" />
                <span className="visually-hidden">Rating</span>
                {course.rating}
              </span>
            )}
          </div>
        )}
        {children && <div className="course-card-actions">{children}</div>}
      </div>
    </li>
  );
}
