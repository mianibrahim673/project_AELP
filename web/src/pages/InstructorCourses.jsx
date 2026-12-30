import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Badge from '../components/Badge.jsx';
import Button from '../components/Button.jsx';
import Card from '../components/Card.jsx';
import CourseImage from '../components/CourseImage.jsx';
import LoadState from '../components/LoadState.jsx';
import { COURSE_STATUSES } from '../config/courses.js';
import { api, errorMessage } from '../lib/api.js';
import { dayText, priceText } from '../lib/format.js';

const PAGE = '/instructor/courses';
const ALL = { value: 'all', label: 'All' };

function CourseTable({ courses }) {
  return (
    <div className="card table-card">
      <table className="table">
        <thead>
          <tr>
            <th scope="col">Course</th>
            <th scope="col">Students</th>
            <th scope="col">Rating</th>
            <th scope="col">Price</th>
            <th scope="col">Status</th>
          </tr>
        </thead>
        <tbody>
          {courses.map(({ id, title, category, coverUrl, students, rating, price, status, waitsUntil, refusal, pendingEdit }) => {
            const { label, tone } = COURSE_STATUSES.find(({ value }) => value === status);
            return (
              <tr key={id}>
                <td className="course-cell">
                  <CourseImage url={coverUrl} title={title} category={category?.name} />
                  <Link to={`${PAGE}/${id}`} className="text-link">
                    {title}
                  </Link>
                </td>
                <td>
                  {students > 0 ? (
                    <Link to={`${PAGE}/${id}/students`} className="text-link" aria-label={`Students of ${title}: ${students}`}>
                      {students}
                    </Link>
                  ) : (
                    students
                  )}
                </td>
                <td className="no-wrap">{rating ?? 'None yet'}</td>
                <td className="no-wrap">{priceText(price)}</td>
                <td>
                  <Badge tone={tone}>{label}</Badge>
                  {waitsUntil && <span className="muted small table-note">From {dayText(waitsUntil)}</span>}
                  {pendingEdit && !pendingEdit.refusal && (
                    <span className="muted small table-note">Changes in review</span>
                  )}
                  {(refusal || pendingEdit?.refusal) && <span className="form-error small table-note">Sent back</span>}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default function InstructorCourses() {
  // null until loaded.
  const [courses, setCourses] = useState(null);
  const [message, setMessage] = useState('');
  const [filter, setFilter] = useState(ALL);

  const load = useCallback(async () => {
    setMessage('');
    try {
      setCourses((await api(PAGE)).courses);
    } catch (error) {
      setMessage(errorMessage(error));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const shown = courses?.filter(({ status }) => filter === ALL || status === filter.value);

  return (
    <>
      <div className="page-header">
        <div>
          <h1>My courses</h1>
          <p className="muted">Manage drafts and published courses.</p>
        </div>
        <Button to={`${PAGE}/new`}>Create course</Button>
      </div>

      {!courses && <LoadState message={message} onRetry={load} />}
      {courses?.length === 0 && (
        <Card title="No courses yet">
          <p className="muted">Press “Create course” to start your first one. Only you see it while it is a draft.</p>
        </Card>
      )}
      {courses?.length > 0 && (
        <>
          <div className="chips" role="group" aria-label="Show courses by status">
            {[ALL, ...COURSE_STATUSES].map((item) => (
              <button
                key={item.value}
                type="button"
                className="chip"
                aria-pressed={item === filter}
                onClick={() => setFilter(item)}
              >
                {item.label}
              </button>
            ))}
          </div>
          {shown.length > 0 ? (
            <CourseTable courses={shown} />
          ) : (
            <Card>
              <p className="muted">You have no courses with the status “{filter.label}”.</p>
            </Card>
          )}
        </>
      )}
    </>
  );
}
