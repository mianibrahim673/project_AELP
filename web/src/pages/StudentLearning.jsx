import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Button from '../components/Button.jsx';
import Card from '../components/Card.jsx';
import LearningHeader from '../components/LearningHeader.jsx';
import LoadState from '../components/LoadState.jsx';
import ProgressLine from '../components/ProgressLine.jsx';
import StoredImage from '../components/StoredImage.jsx';
import { api, errorMessage } from '../lib/api.js';

function nextText({ next, isComplete }) {
  if (next) return `, next: ${next.title}`;
  return isComplete ? '' : ', the next lesson opens later';
}

// The courses of a student. completed: only the finished ones, or only the others.
export default function StudentLearning({ completed = false }) {
  // null until loaded.
  const [courses, setCourses] = useState(null);
  const [message, setMessage] = useState('');

  const load = useCallback(async () => {
    setMessage('');
    try {
      setCourses((await api('/student/learning')).courses);
    } catch (error) {
      setMessage(errorMessage(error));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const shown = courses?.filter(({ isComplete }) => isComplete === completed);
  return (
    <>
      <LearningHeader />
      {!courses && <LoadState message={message} onRetry={load} />}
      {shown?.length === 0 && (
        <Card title={completed ? 'No completed courses yet' : 'No course in progress'}>
          <p className="muted">
            {completed
              ? 'A course appears here when all its lessons are done.'
              : 'Enroll in a course to start learning.'}
          </p>
          {!completed && <Button to="/student/courses">Browse courses</Button>}
        </Card>
      )}
      {shown?.length > 0 && (
        <Card>
          <ul className="status-list">
            {shown.map((course) => {
              const { id, title, instructor, coverUrl, done, total } = course;
              return (
                <li key={id} className="learning-row">
                  <StoredImage className="cover" url={coverUrl} alt="" fallback={<span className="cover" />} />
                  <div className="resource-name">
                    <strong>
                      <Link to={`/student/learning/${id}`} className="text-link">
                        {title}
                      </Link>
                    </strong>
                    <span className="muted small table-note">{instructor}</span>
                    <ProgressLine
                      done={done.length}
                      total={total}
                      label={`Progress of ${title}`}
                      next={nextText(course)}
                    />
                  </div>
                  <Button
                    variant="secondary"
                    to={`/student/learning/${id}`}
                    aria-label={`${completed ? 'Open' : 'Continue'} ${title}`}
                  >
                    {completed ? 'Open' : 'Continue'}
                  </Button>
                </li>
              );
            })}
          </ul>
        </Card>
      )}
    </>
  );
}
