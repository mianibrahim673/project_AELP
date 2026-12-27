import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Badge from '../components/Badge.jsx';
import Button from '../components/Button.jsx';
import Card from '../components/Card.jsx';
import LoadState from '../components/LoadState.jsx';
import { api, errorMessage } from '../lib/api.js';
import { momentText } from '../lib/format.js';

const PAGE = '/instructor/quizzes';

export default function InstructorQuizzes() {
  // { quizzes, courses }, or null until loaded.
  const [data, setData] = useState(null);
  const [message, setMessage] = useState('');

  const load = useCallback(async () => {
    setMessage('');
    try {
      setData(await api(PAGE));
    } catch (error) {
      setMessage(errorMessage(error));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Quizzes</h1>
          <p className="muted">Students take the open quizzes on the page of their course.</p>
        </div>
        {data?.courses.length > 0 && <Button to={`${PAGE}/new`}>Create quiz</Button>}
      </div>
      {!data && <LoadState message={message} onRetry={load} />}
      {data?.courses.length === 0 && (
        <Card title="Create a course first">
          <p className="muted">A quiz belongs to one of your courses, and you have none yet.</p>
          <Button to="/instructor/courses/new">Create course</Button>
        </Card>
      )}
      {data?.courses.length > 0 && data.quizzes.length === 0 && (
        <Card title="No quizzes yet">
          <p className="muted">Press “Create quiz” to write your first one.</p>
        </Card>
      )}
      {data?.quizzes.length > 0 && (
        <div className="card table-card">
          <table className="table">
            <thead>
              <tr>
                <th scope="col">Quiz</th>
                <th scope="col">Questions</th>
                <th scope="col">Pass mark</th>
                <th scope="col">Time limit</th>
                <th scope="col">Students</th>
                <th scope="col">Last changed</th>
              </tr>
            </thead>
            <tbody>
              {data.quizzes.map(({ id, title, course, questions, passPercent, timeLimit, isOpen, updatedAt }) => (
                <tr key={id}>
                  <td>
                    <Link to={`${PAGE}/${id}`} className="text-link">
                      {title}
                    </Link>
                    <span className="muted small table-note">{course?.title ?? 'Deleted course'}</span>
                  </td>
                  <td>{questions}</td>
                  <td>{passPercent}%</td>
                  <td className="no-wrap">{timeLimit ? `${timeLimit} min` : 'None'}</td>
                  <td>{isOpen ? <Badge tone="green">Open</Badge> : <Badge>Closed</Badge>}</td>
                  <td>{momentText(updatedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
