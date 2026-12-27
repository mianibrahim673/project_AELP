import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Badge from '../components/Badge.jsx';
import Card from '../components/Card.jsx';
import LoadState from '../components/LoadState.jsx';
import { api, errorMessage } from '../lib/api.js';
import { dayText, today } from '../lib/format.js';

// One assignment or project for an enrolled student.
export default function StudentTask() {
  const { id } = useParams();
  // null until loaded.
  const [task, setTask] = useState(null);
  const [message, setMessage] = useState('');

  const load = useCallback(async () => {
    setTask(null);
    setMessage('');
    try {
      setTask((await api(`/student/tasks/${id}`)).task);
    } catch (error) {
      setMessage(errorMessage(error));
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  if (!task) {
    return (
      <>
        <h1>Assignment or project</h1>
        <LoadState message={message} onRetry={load} />
      </>
    );
  }

  const { kind, title, course, instructions, dueOn, marks, criteria, passMarks } = task;
  const isProject = kind === 'project';
  return (
    <>
      <p>
        <Link to={`/student/learning/${course.id}`} className="text-link">
          Back to {course.title}
        </Link>
      </p>
      <div className="page-header">
        <div>
          <h1>{title}</h1>
          <p className="muted">
            {isProject ? 'Project' : 'Assignment'}, {course.title}, due {dayText(dueOn)}
          </p>
        </div>
        {dueOn < today() && <Badge tone="gold">Due date is over</Badge>}
      </div>
      <div className="side-layout">
        <Card title="Instructions">
          <p className="long-text">{instructions}</p>
        </Card>
        <Card title={isProject ? 'How it is marked' : 'About this assignment'}>
          <dl className="fee-lines">
            {!isProject && (
              <div>
                <dt>Due date</dt>
                <dd>{dayText(dueOn)}</dd>
              </div>
            )}
            {criteria.map(({ name, marks: part }) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>{part}</dd>
              </div>
            ))}
            <div>
              <dt>Total marks</dt>
              <dd>{marks}</dd>
            </div>
            {isProject && (
              <div>
                <dt>Pass mark</dt>
                <dd>{passMarks}</dd>
              </div>
            )}
          </dl>
          <p className="muted small">You cannot hand in your work on this website yet.</p>
        </Card>
      </div>
    </>
  );
}
