import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Badge from '../components/Badge.jsx';
import Button from '../components/Button.jsx';
import Card from '../components/Card.jsx';
import Field from '../components/Field.jsx';
import LoadState from '../components/LoadState.jsx';
import ProgressLine from '../components/ProgressLine.jsx';
import { api, errorMessage } from '../lib/api.js';
import { dayText, pakistanDay, today } from '../lib/format.js';
import { hasWords } from '../lib/search.js';

const PAGE = '/instructor/courses';
const PAGE_SIZE = 50;

const dayOf = (moment) => (pakistanDay(moment) === today() ? 'Today' : dayText(pakistanDay(moment)));

function StatusBadge({ done, total, lastActiveAt }) {
  if (total > 0 && done === total) return <Badge tone="green">Completed</Badge>;
  return done > 0 || lastActiveAt ? <Badge tone="blue">In progress</Badge> : <Badge>Not started</Badge>;
}

// The enrolled students of one course, for its instructor.
export default function InstructorStudents() {
  const { id } = useParams();
  // { course, students }, or null until loaded.
  const [data, setData] = useState(null);
  const [message, setMessage] = useState('');
  const [search, setSearch] = useState('');
  const [shown, setShown] = useState(PAGE_SIZE);

  const load = useCallback(async () => {
    setData(null);
    setMessage('');
    try {
      setData(await api(`${PAGE}/${id}/students`));
    } catch (error) {
      setMessage(errorMessage(error));
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const back = (
    <p>
      <Link to={PAGE} className="text-link">
        Back to my courses
      </Link>
    </p>
  );
  if (!data) {
    return (
      <>
        {back}
        <h1>Student progress</h1>
        <LoadState message={message} onRetry={load} />
      </>
    );
  }

  const { course, students } = data;
  const total = course.lessons;
  const lessonsDone = students.reduce((sum, { done }) => sum + done, 0);
  const average = lessonsDone / Math.max(total * students.length, 1);
  const stats = [
    ['Enrolled', students.length],
    // Rounded down, so 100% always means that everybody has finished.
    ['Average progress', `${Math.floor(average * 100)}%`],
    ['Completed', students.filter(({ done }) => total > 0 && done === total).length],
  ];
  const taken = students.map(({ quizAverage }) => quizAverage).filter((one) => one !== null);
  if (taken.length > 0) {
    stats.push(['Average quiz score', `${Math.floor(taken.reduce((sum, one) => sum + one, 0) / taken.length)}%`]);
  }
  const found = students.filter(({ name }) => hasWords(name, search));

  return (
    <>
      {back}
      <div className="page-header">
        <div>
          <h1>Student progress</h1>
          <p className="muted">{course.title}</p>
        </div>
        <Button variant="secondary" to={`${PAGE}/${id}/groups`}>
          Groups
        </Button>
      </div>
      {students.length === 0 ? (
        <Card title="No students yet">
          <p className="muted">You see your students here after they enroll in this course.</p>
        </Card>
      ) : (
        <div className="stack">
          <div className="balance-row">
            {stats.map(([label, value]) => (
              <section key={label} className="card balance-card">
                <h2 className="muted small">{label}</h2>
                <p>{value}</p>
              </section>
            ))}
          </div>
          <Field
            label="Search students"
            type="search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setShown(PAGE_SIZE);
            }}
          />
          {found.length === 0 ? (
            <Card>
              <p className="muted">No student has this name.</p>
            </Card>
          ) : (
            <div className="card table-card">
              <table className="table">
                <thead>
                  <tr>
                    <th scope="col">Student</th>
                    <th scope="col">Progress</th>
                    <th scope="col">Quiz average</th>
                    <th scope="col">Last active</th>
                    <th scope="col">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {found.slice(0, shown).map(({ id: key, name, joinedAt, done, quizAverage, lastActiveAt }) => (
                    <tr key={key}>
                      <td>
                        {name}
                        <span className="muted small table-note no-wrap">Joined {dayOf(joinedAt)}</span>
                      </td>
                      <td>
                        <ProgressLine done={done} total={total} label={`Progress of ${name}`} />
                      </td>
                      <td>{quizAverage === null ? 'None' : `${quizAverage}%`}</td>
                      <td className="no-wrap">{lastActiveAt ? dayOf(lastActiveAt) : 'Never'}</td>
                      <td className="no-wrap">
                        <StatusBadge done={done} total={total} lastActiveAt={lastActiveAt} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {found.length > shown && (
            <Button variant="secondary" onClick={() => setShown(shown + PAGE_SIZE)}>
              Show more
            </Button>
          )}
          <p className="muted small">
            “Last active” is the day when the student last opened a lesson of this course.
            “Quiz average” uses the best result of each quiz that the student has taken.
          </p>
        </div>
      )}
    </>
  );
}
