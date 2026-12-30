import { Check, Clock, Lock, Play, Star, UserRound } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { api, errorMessage } from '../lib/api.js';
import { dayText, durationText, priceText, today } from '../lib/format.js';
import Badge from './Badge.jsx';
import Button from './Button.jsx';
import Card from './Card.jsx';
import CourseActions from './CourseActions.jsx';
import CourseCard from './CourseCard.jsx';
import CourseImage from './CourseImage.jsx';
import InstructorCard from './InstructorCard.jsx';
import LessonVideo from './LessonVideo.jsx';
import LoadState from './LoadState.jsx';

const counted = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;

// "12 lessons, 3 h 20 min". Without the time when the length of a video is not known.
function sizeText(lessons) {
  const known = lessons.every(({ duration }) => duration !== null);
  const seconds = lessons.reduce((sum, { duration }) => sum + duration, 0);
  return [counted(lessons.length, 'lesson'), known && seconds > 0 && durationText(seconds)].filter(Boolean).join(', ');
}

// "Free preview, 14 min" or "14 min, opens on Mon, 4 Jan 2027"
const lessonText = ({ duration, availableFrom, freePreview }) =>
  [
    freePreview && 'Free preview',
    duration === null ? 'Video' : durationText(duration),
    availableFrom > today() && `opens on ${dayText(availableFrom)}`,
  ]
    .filter(Boolean)
    .join(', ');

// playing: the id of the free lesson that plays, or null.
function Content({ sections, lessons, playing, onWatch }) {
  return (
    <Card title="Course content">
      {sections
        .map((section) => ({ ...section, lessons: lessons.filter((lesson) => lesson.section === section.id) }))
        .filter((section) => section.lessons.length > 0)
        .map((section) => (
          <div key={section.id}>
            <h3 className="portfolio-title">{section.title}</h3>
            <ul className="status-list">
              {section.lessons.map((lesson) => (
                <li key={lesson.id}>
                  <span className="role-icon">
                    {lesson.freePreview ? (
                      <Play size={20} aria-hidden="true" />
                    ) : (
                      <Lock size={20} aria-hidden="true" />
                    )}
                  </span>
                  <div className="resource-name">
                    <strong>{lesson.title}</strong>
                    <span className="muted small table-note">{lessonText(lesson)}</span>
                  </div>
                  {lesson.freePreview && (
                    <Button
                      variant="text"
                      aria-label={`Watch ${lesson.title}`}
                      disabled={lesson.id === playing}
                      onClick={() => onWatch(lesson.id)}
                    >
                      {lesson.id === playing ? 'Playing' : 'Watch'}
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
    </Card>
  );
}

// Everything a student can read before enrolling. base: the address of the list of courses.
export default function CourseDetails({ base }) {
  const { id } = useParams();
  // The search of the list, so "Back to courses" shows the same results again.
  const { state } = useLocation();
  // { course, related }, or null until loaded.
  const [data, setData] = useState(null);
  const [message, setMessage] = useState('');
  // The id of the free lesson that plays in place of the cover, or null.
  const [playing, setPlaying] = useState(null);
  const player = useRef(null);

  const load = useCallback(
    async (signal) => {
      setMessage('');
      setData(null);
      setPlaying(null);
      try {
        const result = await api(`/courses/${id}`, { signal });
        if (!signal?.aborted) setData(result);
      } catch (error) {
        if (!signal?.aborted) setMessage(errorMessage(error));
      }
    },
    [id],
  );

  useEffect(() => {
    // A related course opens on the same page, so it must start at the top again.
    window.scrollTo(0, 0);
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

  // The player is at the top, and the lesson that was clicked may be far below it.
  useEffect(() => {
    if (playing) player.current?.scrollIntoView({ block: 'nearest' });
  }, [playing]);

  const back = (
    <p>
      <Link to={`${base}${state?.search ?? ''}`} className="text-link">
        Back to courses
      </Link>
    </p>
  );
  if (!data) {
    return (
      <>
        {back}
        <h1>Course details</h1>
        <LoadState message={message} onRetry={() => load()} />
      </>
    );
  }

  const { course, related } = data;
  const { lessons, instructor } = course;
  const played = lessons.find((lesson) => lesson.id === playing);
  const firstFree = lessons.find((lesson) => lesson.freePreview);

  return (
    <>
      {back}
      <div className="course-layout">
        <div className="course-intro">
          <p className="tag-list">
            {course.category && <Badge tone="blue">{course.category.name}</Badge>}
            <Badge>{course.level}</Badge>
          </p>
          <h1>{course.title}</h1>
          <p className="bio">{course.description}</p>
          <ul className="course-facts">
            {instructor && (
              <li>
                <UserRound size={17} aria-hidden="true" />
                {instructor.fullName}
              </li>
            )}
            <li>
              <Star size={17} aria-hidden="true" />
              {course.rating ?? 'No ratings yet'}
            </li>
            <li>
              <Clock size={17} aria-hidden="true" />
              {sizeText(lessons)}
            </li>
          </ul>
          {played ? (
            <div ref={player} className="preview-player">
              <LessonVideo
                key={playing}
                path={`/courses/${id}/lessons/${playing}/preview`}
                title={played.title}
                autoPlay
              />
              <p role="status">
                Free preview: <strong>{played.title}</strong>
              </p>
            </div>
          ) : (
            <>
              <CourseImage url={course.coverUrl} title={course.title} category={course.category?.name} />
              {firstFree && (
                <Button variant="secondary" onClick={() => setPlaying(firstFree.id)}>
                  Watch free preview
                </Button>
              )}
            </>
          )}
        </div>
        <Card className="buy-card">
          <h2 className="course-price">{priceText(course.price)}</h2>
          <CourseActions course={course} />
          <dl className="fee-lines">
            <div>
              <dt>Level</dt>
              <dd>{course.level}</dd>
            </div>
            <div>
              <dt>Lessons</dt>
              <dd>{lessons.length}</dd>
            </div>
            <div>
              <dt>Files</dt>
              <dd>{course.files}</dd>
            </div>
          </dl>
        </Card>
        <div className="stack">
          <Card title="What you will learn">
            <ul className="checklist">
              {course.outcomes.map((outcome) => (
                <li key={outcome} className="done">
                  <Check size={20} aria-hidden="true" />
                  {outcome}
                </li>
              ))}
            </ul>
          </Card>
          <Content sections={course.sections} lessons={lessons} playing={playing} onWatch={setPlaying} />
          <Card title="Your instructor">
            {instructor ? (
              <InstructorCard profile={instructor} />
            ) : (
              <p className="muted">This instructor has deleted their account.</p>
            )}
          </Card>
        </div>
      </div>

      {related.length > 0 && (
        <section className="related">
          <h2>Related courses</h2>
          <ul className="course-grid">
            {related.map((one) => (
              <CourseCard key={one.id} course={one} base={base} />
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
