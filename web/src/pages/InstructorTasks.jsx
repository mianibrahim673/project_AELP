import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Badge from '../components/Badge.jsx';
import Button from '../components/Button.jsx';
import Card from '../components/Card.jsx';
import LoadState from '../components/LoadState.jsx';
import { api, errorMessage } from '../lib/api.js';
import { dayText } from '../lib/format.js';

const PAGE = '/instructor/assignments';

export default function InstructorTasks() {
  // { tasks, courses }, or null until loaded.
  const [data, setData] = useState(null);
  const [message, setMessage] = useState('');

  const load = useCallback(async () => {
    setMessage('');
    try {
      setData(await api('/instructor/tasks'));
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
          <h1>Assignments and projects</h1>
          <p className="muted">Students read them on the page of their course. They cannot hand in work here yet.</p>
        </div>
        {data?.courses.length > 0 && <Button to={`${PAGE}/new`}>Create new</Button>}
      </div>
      {!data && <LoadState message={message} onRetry={load} />}
      {data?.courses.length === 0 && (
        <Card title="Create a course first">
          <p className="muted">An assignment or project belongs to one of your courses, and you have none yet.</p>
          <Button to="/instructor/courses/new">Create course</Button>
        </Card>
      )}
      {data?.courses.length > 0 && data.tasks.length === 0 && (
        <Card title="No assignments or projects yet">
          <p className="muted">Press “Create new” to write your first one.</p>
        </Card>
      )}
      {data?.tasks.length > 0 && (
        <div className="card table-card">
          <table className="table">
            <thead>
              <tr>
                <th scope="col">Title</th>
                <th scope="col">Type</th>
                <th scope="col">Due date</th>
                <th scope="col">Marks</th>
                <th scope="col">Students</th>
              </tr>
            </thead>
            <tbody>
              {data.tasks.map(({ id, kind, title, course, dueOn, marks, isOpen }) => (
                <tr key={id}>
                  <td>
                    <Link to={`${PAGE}/${id}`} className="text-link">
                      {title}
                    </Link>
                    <span className="muted small table-note">{course?.title ?? 'Deleted course'}</span>
                  </td>
                  <td>{kind === 'project' ? 'Project' : 'Assignment'}</td>
                  <td>{dayText(dueOn)}</td>
                  <td>{marks}</td>
                  <td>{isOpen ? <Badge tone="green">Shown</Badge> : <Badge>Hidden</Badge>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
