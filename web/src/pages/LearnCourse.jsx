import { FileText, Lock, Play, Video } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import Button from '../components/Button.jsx';
import Card from '../components/Card.jsx';
import DownloadLink from '../components/DownloadLink.jsx';
import LessonVideo from '../components/LessonVideo.jsx';
import LoadState from '../components/LoadState.jsx';
import { api, errorMessage } from '../lib/api.js';
import { dayText, durationText, fileSize, momentText } from '../lib/format.js';

function lessonText({ duration, availableFrom, isOpen }) {
  if (!isOpen) return `Opens on ${dayText(availableFrom)}`;
  return duration === null ? 'Video' : durationText(duration);
}

function Lessons({ course, path, current }) {
  return (
    <Card title="Lessons">
      {course.sections
        .map((section) => ({ ...section, lessons: course.lessons.filter((one) => one.section === section.id) }))
        .filter((section) => section.lessons.length > 0)
        .map((section) => (
          <div key={section.id}>
            <h3 className="portfolio-title">{section.title}</h3>
            <ul className="lesson-links">
              {section.lessons.map((lesson) => {
                const text = (
                  <>
                    {lesson.isOpen ? (
                      <Play size={18} aria-hidden="true" />
                    ) : (
                      <Lock size={18} aria-hidden="true" />
                    )}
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
        {classes.map(({ id, title, startsAt, minutes, meetingUrl }) => (
          <li key={id}>
            <span className="role-icon">
              <Video size={20} aria-hidden="true" />
            </span>
            <div className="resource-name">
              <strong>{title}</strong>
              <span className="muted small table-note">
                {momentText(startsAt)}, {durationText(minutes * 60)}
              </span>
            </div>
            <a
              className="button button-secondary"
              href={meetingUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Join ${title}`}
            >
              Join
            </a>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function Files({ course, base }) {
  const placeOf = (id) => course.sections.find((section) => section.id === id)?.title ?? 'Whole course';
  return (
    <Card title="Files">
      <ul className="status-list">
        {course.resources.map(({ id, title, type, size, section, allowDownload }) => (
          <li key={id}>
            <span className="role-icon">
              <FileText size={20} aria-hidden="true" />
            </span>
            <div className="resource-name">
              <strong>{title}</strong>
              <span className="muted small table-note">
                {placeOf(section)}, {type.toUpperCase()}, {fileSize(size)}
              </span>
            </div>
            {allowDownload ? (
              <DownloadLink path={`${base}/resources/${id}/file`} aria-label={`Download ${title}`}>
                Download
              </DownloadLink>
            ) : (
              <span className="muted small">Download is turned off</span>
            )}
          </li>
        ))}
      </ul>
    </Card>
  );
}

// The course of an enrolled student: videos, files and live classes.
export default function LearnCourse() {
  const { id, lessonId } = useParams();
  const { state } = useLocation();
  // null until loaded.
  const [course, setCourse] = useState(null);
  const [message, setMessage] = useState('');
  const path = `/student/learning/${id}`;

  const load = useCallback(async () => {
    setCourse(null);
    setMessage('');
    try {
      setCourse((await api(`/student/learning/${id}`)).course);
    } catch (error) {
      setMessage(errorMessage(error));
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  if (!course) {
    return (
      <>
        <h1>Your course</h1>
        <LoadState message={message} onRetry={load} />
      </>
    );
  }

  const open = course.lessons.filter((lesson) => lesson.isOpen);
  // Without a lesson in the address, the first one. A wrong or closed one also opens the first.
  const current = open.find((lesson) => lesson.id === lessonId) ?? open[0];
  const place = open.indexOf(current);
  const [previous, next] = [open[place - 1], open[place + 1]];

  return (
    <>
      <h1>{course.title}</h1>
      <p className="muted">By {course.instructor}</p>
      <p className="form-success" role="status">
        {state?.notice}
      </p>
      <div className="course-layout">
        <div>
          {current ? (
            <Card title={current.title} className="lesson-player">
              <LessonVideo key={current.id} path={`${path}/lessons/${current.id}/video`} title={current.title} />
              <div className="header-actions">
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
        <Lessons course={course} path={path} current={current} />
        <div className="stack">
          {course.liveClasses.length > 0 && <LiveClasses classes={course.liveClasses} />}
          {course.resources.length > 0 && <Files course={course} base={path} />}
        </div>
      </div>
    </>
  );
}
