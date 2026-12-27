import { CircleCheck, ClipboardList, FileText, FolderKanban, Lock, Play, Video } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import Badge from '../components/Badge.jsx';
import Button from '../components/Button.jsx';
import Card from '../components/Card.jsx';
import CourseFiles from '../components/CourseFiles.jsx';
import LessonPlayer from '../components/LessonPlayer.jsx';
import LoadState from '../components/LoadState.jsx';
import ProgressLine from '../components/ProgressLine.jsx';
import { api, errorMessage } from '../lib/api.js';
import { dayText, durationText, momentText } from '../lib/format.js';

function lessonText({ duration, availableFrom, isOpen }) {
  if (!isOpen) return `Opens on ${dayText(availableFrom)}`;
  return duration === null ? 'Video' : durationText(duration);
}

function Lessons({ course, path, current, progress }) {
  const { done, total } = progress;
  return (
    <Card title="Lessons">
      <ProgressLine done={done.length} total={total} label="Your progress" />
      {course.sections
        .map((section) => ({ ...section, lessons: course.lessons.filter((one) => one.section === section.id) }))
        .filter((section) => section.lessons.length > 0)
        .map((section) => (
          <div key={section.id}>
            <h3 className="portfolio-title">{section.title}</h3>
            <ul className="lesson-links">
              {section.lessons.map((lesson) => {
                const isDone = done.includes(lesson.id);
                const text = (
                  <>
                    {!lesson.isOpen && <Lock size={18} aria-hidden="true" />}
                    {lesson.isOpen && !isDone && <Play size={18} aria-hidden="true" />}
                    {isDone && <CircleCheck size={18} className="lesson-done" role="img" aria-label="Done:" />}
                    <span>
                      <strong>{lesson.title}</strong>
                      <span className="muted small table-note">{lessonText(lesson)}</span>
                    </span>
                  </>
                );
                return (
                  <li key={lesson.id}>
                    {lesson.isOpen ? (
                      <Link to={`${path}/${lesson.id}`} aria-current={lesson.id === current?.id ? 'true' : undefined}>
                        {text}
                      </Link>
                    ) : (
                      <span className="lesson-locked">{text}</span>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
    </Card>
  );
}

function LiveClasses({ classes }) {
  return (
    <Card title="Live classes">
      <ul className="status-list">
        {classes.map(({ id, title, group, startsAt, minutes }) => (
          <li key={id}>
            <span className="role-icon">
              <Video size={20} aria-hidden="true" />
            </span>
            <div className="resource-name">
              <strong>{title}</strong>
              <span className="muted small table-note">
                {momentText(startsAt)}, {durationText(minutes * 60)}
              </span>
              {group && <span className="muted small table-note">Only for your group, {group}</span>}
            </div>
            <Button variant="secondary" to={`/student/classes/${id}`} aria-label={`Open class ${title}`}>
              Open class
            </Button>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function Recordings({ recordings }) {
  return (
    <Card title="Class recordings">
      <ul className="status-list">
        {recordings.map(({ id, title, startsAt, duration }) => (
          <li key={id}>
            <span className="role-icon">
              <Play size={20} aria-hidden="true" />
            </span>
            <div className="resource-name">
              <strong>{title}</strong>
              <span className="muted small table-note">
                {[momentText(startsAt), duration !== null && durationText(duration)].filter(Boolean).join(', ')}
              </span>
            </div>
            <Button variant="secondary" to={`/student/classes/${id}`} aria-label={`Watch the recording of ${title}`}>
              Watch
            </Button>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function Quizzes({ quizzes }) {
  return (
    <Card title="Quizzes">
      <ul className="status-list">
        {quizzes.map(({ id, title, questions, timeLimit, isOpen, isRunning, best }) => (
          <li key={id}>
            <span className="role-icon">
              <ClipboardList size={20} aria-hidden="true" />
            </span>
            <div className="resource-name">
              <strong>{title}</strong>
              <span className="muted small table-note">
                {[
                  `${questions} ${questions === 1 ? 'question' : 'questions'}`,
                  timeLimit && durationText(timeLimit * 60),
                  !isOpen && 'closed',
                ]
                  .filter(Boolean)
                  .join(', ')}
              </span>
              {best && (
                <Badge tone={best.passed ? 'green' : 'red'}>
                  {best.passed ? 'Passed' : 'Not passed'}, {best.score} / {best.total}
                </Badge>
              )}
            </div>
            <Button variant="secondary" to={`/student/quizzes/${id}`} aria-label={`Open quiz ${title}`}>
              {isRunning ? 'Continue' : 'Open quiz'}
            </Button>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function Assignments({ tasks }) {
  return (
    <Card title="Assignments and projects">
      <ul className="status-list">
        {tasks.map(({ id, kind, title, dueOn, marks }) => (
          <li key={id}>
            <span className="role-icon">
              {kind === 'project' ? <FolderKanban size={20} aria-hidden="true" /> : <FileText size={20} aria-hidden="true" />}
            </span>
            <div className="resource-name">
              <strong>{title}</strong>
              <span className="muted small table-note">
                {kind === 'project' ? 'Project, due' : 'Due'} {dayText(dueOn)}, {marks} {marks === 1 ? 'mark' : 'marks'}
              </span>
            </div>
            <Button variant="secondary" to={`/student/assignments/${id}`} aria-label={`Open ${kind} ${title}`}>
              Open
            </Button>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function Files({ course, path }) {
  const placeOf = (id) => course.sections.find((section) => section.id === id)?.title ?? 'Whole course';
  return (
    <Card title="Files">
      <CourseFiles files={course.resources} path={path} placeOf={placeOf} />
      <Button variant="secondary" className="list-button" to={`${path}/files`}>
        Search all files
      </Button>
    </Card>
  );
}

// saved: the progress when the page was opened.
function Room({ course, saved }) {
  const { lessonId } = useParams();
  const { state } = useLocation();
  const navigate = useNavigate();
  const [progress, setProgress] = useState(saved);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  // Where the student stopped in each video: { [id of the lesson]: second }.
  const [places, setPlaces] = useState(() => Object.fromEntries(course.lessons.map((one) => [one.id, one.position])));
  // The lesson that starts by itself, because the one before it has ended.
  const [autoplayId, setAutoplayId] = useState(null);
  const path = `/student/learning/${course.id}`;

  const open = course.lessons.filter((lesson) => lesson.isOpen);
  // Without a lesson in the address, the page continues where the student stopped.
  const current = [lessonId, saved.next?.id].map((id) => open.find((lesson) => lesson.id === id)).find(Boolean) ?? open[0];
  const currentId = current?.id;
  const place = open.indexOf(current);
  const [previous, next] = [open[place - 1], open[place + 1]];
  const isDone = progress.done.includes(currentId);

  // The next visit starts at this lesson. The page also works when this could not be saved.
  useEffect(() => {
    if (currentId) api(`${path}/lessons/${currentId}/progress`, { method: 'PUT', body: {} }).catch(() => {});
  }, [path, currentId]);

  async function mark(done) {
    setMessage('');
    setBusy(true);
    try {
      const result = await api(`${path}/lessons/${currentId}/progress`, { method: 'PUT', body: { done } });
      setProgress(result.progress);
    } catch (error) {
      setMessage(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <p>
        <Link to="/student/learning" className="text-link">
          Back to My learning
        </Link>
      </p>
      <h1>{course.title}</h1>
      <p className="muted">By {course.instructor}</p>
      <p className="form-success" role="status">
        {progress.isComplete && !saved.isComplete ? 'Well done! You have finished this course.' : state?.notice}
      </p>
      <div className="course-layout">
        <div>
          {current ? (
            <Card title={current.title} className="lesson-player">
              <LessonPlayer
                key={currentId}
                path={`${path}/lessons/${currentId}`}
                title={current.title}
                startAt={places[currentId]}
                autoPlay={currentId === autoplayId}
                onPlace={(second) => setPlaces((all) => ({ ...all, [currentId]: second }))}
                onEnded={(playNext) => {
                  mark(true);
                  if (!playNext || !next) return;
                  setAutoplayId(next.id);
                  navigate(`${path}/${next.id}`);
                }}
              />
              {message && (
                <p className="form-error small" role="alert">
                  {message}
                </p>
              )}
              <div className="header-actions">
                <Button variant="secondary" disabled={busy} onClick={() => mark(!isDone)}>
                  {isDone ? 'Mark as not done' : 'Mark as done'}
                </Button>
                {previous && (
                  <Button variant="secondary" to={`${path}/${previous.id}`}>
                    Previous lesson
                  </Button>
                )}
                {next && <Button to={`${path}/${next.id}`}>Next lesson</Button>}
              </div>
            </Card>
          ) : (
            <Card title="No lesson is open yet">
              <p className="muted">The list shows when each lesson opens.</p>
            </Card>
          )}
        </div>
        <Lessons course={course} path={path} current={current} progress={progress} />
        <div className="stack">
          {course.liveClasses.length > 0 && <LiveClasses classes={course.liveClasses} />}
          {course.quizzes.length > 0 && <Quizzes quizzes={course.quizzes} />}
          {course.tasks.length > 0 && <Assignments tasks={course.tasks} />}
          {course.recordings.length > 0 && <Recordings recordings={course.recordings} />}
          {course.resources.length > 0 && <Files course={course} path={path} />}
        </div>
      </div>
    </>
  );
}

// The course of an enrolled student: videos, files, quizzes, assignments, projects and live classes.
export default function LearnCourse() {
  const { id } = useParams();
  // { course, progress }, or null until loaded.
  const [data, setData] = useState(null);
  const [message, setMessage] = useState('');

  const load = useCallback(async () => {
    setData(null);
    setMessage('');
    try {
      setData(await api(`/student/learning/${id}`));
    } catch (error) {
      setMessage(errorMessage(error));
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  if (!data) {
    return (
      <>
        <h1>Your course</h1>
        <LoadState message={message} onRetry={load} />
      </>
    );
  }

  return <Room key={data.course.id} course={data.course} saved={data.progress} />;
}
