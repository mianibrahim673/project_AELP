import { BookOpen } from 'lucide-react';
import Button from './Button.jsx';
import CourseCard from './CourseCard.jsx';

// The newest courses on the home page.
// courses: null while loading, then the list. isFailed: the list could not be loaded.
// isVisitor: nobody is logged in, so the page can offer to sign up.
export default function NewestCourses({ courses, isFailed, isVisitor }) {
  return (
    <section className="home-section" aria-labelledby="newest-title">
      <div className="page-header">
        <h2 id="newest-title">Newest courses</h2>
        {courses?.length > 0 && (
          <Button to="/courses" variant="text">
            See all courses
          </Button>
        )}
      </div>
      <Content courses={courses} isFailed={isFailed} isVisitor={isVisitor} />
    </section>
  );
}

function Content({ courses, isFailed, isVisitor }) {
  if (isFailed) {
    return (
      <Notice title="The courses are on their own page" text="We could not show the newest ones here just now.">
        <Button to="/courses" variant="secondary">
          Browse courses
        </Button>
      </Notice>
    );
  }
  if (!courses) {
    return (
      <p className="card empty-state muted" role="status">
        Loading courses...
      </p>
    );
  }
  if (courses.length === 0) {
    return (
      <Notice title="The first courses are on their way" text="New courses appear here as soon as they are published.">
        {isVisitor && (
          <Button to="/signup/instructor" variant="secondary">
            Teach a course
          </Button>
        )}
      </Notice>
    );
  }
  return (
    <ul className="course-grid">
      {courses.map((course) => (
        <CourseCard key={course.id} course={course} base="/courses" />
      ))}
    </ul>
  );
}

function Notice({ title, text, children }) {
  return (
    <div className="card empty-state">
      <span className="icon-tile icon-tile-blue">
        <BookOpen size={24} aria-hidden="true" />
      </span>
      <h3>{title}</h3>
      <p className="muted">{text}</p>
      {children}
    </div>
  );
}
