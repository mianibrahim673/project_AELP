import { Clock } from 'lucide-react';
import { EXAMPLE_GIGS } from '../config/gigs.js';
import { priceText } from '../lib/format.js';
import Badge from './Badge.jsx';
import CourseImage from './CourseImage.jsx';

// How the offers of freelancers will look. They have no links, because there is nothing to open yet.
export default function ExampleGigs() {
  return (
    <>
      <p className="gig-note">Coming soon, example gigs</p>
      <ul className="course-grid gig-grid">
        {EXAMPLE_GIGS.map(({ title, topic, skills, price, days }) => (
          <li key={title} className="card gig-card">
            <CourseImage title={title} category={topic} />
            <div className="course-card-text">
              <p className="card-tags">
                {skills.map((skill) => (
                  <Badge key={skill}>{skill}</Badge>
                ))}
              </p>
              <h3>{title}</h3>
              <div className="course-card-foot">
                <strong>From {priceText(price)}</strong>
                <span className="muted small course-rating">
                  <Clock size={16} aria-hidden="true" />
                  {days} days
                </span>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
