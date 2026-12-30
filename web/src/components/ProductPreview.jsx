import { Check, Pause, Play, Video } from 'lucide-react';

const LESSONS = [
  { title: 'What a component is', time: '6 min', isDone: true },
  { title: 'Your first component', time: '9 min', isDone: true },
  { title: 'Props and state', time: '12 min', isNow: true },
  { title: 'Lists and keys', time: '8 min' },
  { title: 'Build a small app', time: '15 min' },
];

function LessonIcon({ isDone, isNow }) {
  if (isDone) return <Check size={15} />;
  return isNow ? <Pause size={14} /> : <Play size={14} />;
}

// An example of a course that is being watched. It is only a picture, so screen readers skip it.
export default function ProductPreview() {
  return (
    <div className="preview" aria-hidden="true">
      <div className="preview-course">
        <div className="preview-screen">
          <pre>
            <span className="code-blue">function</span> <span className="code-gold">Greeting</span>
            {'({ name }) {\n  '}
            <span className="code-blue">return</span>
            {' <h1>Hello, {name}</h1>;\n}'}
          </pre>
          <span className="preview-play">
            <Play size={24} fill="currentColor" />
          </span>
          <span className="preview-time">
            <span />
          </span>
        </div>
        <div className="preview-text">
          <strong>React from zero</strong>
          <span>2 of 5 lessons</span>
          <span className="preview-progress">
            <span />
          </span>
        </div>
        <ul>
          {LESSONS.map((lesson) => (
            <li key={lesson.title} className={(lesson.isNow && 'is-now') || (lesson.isDone && 'is-done') || ''}>
              <span className="preview-mark">
                <LessonIcon {...lesson} />
              </span>
              <span>{lesson.title}</span>
              <span className="preview-length">{lesson.time}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="preview-class">
        <span className="icon-tile icon-tile-green">
          <Video size={20} />
        </span>
        <div>
          <strong>Live class</strong>
          <span>Today at 6:00 PM</span>
        </div>
        <span className="preview-join">Join</span>
      </div>
    </div>
  );
}
