import { useEffect, useRef, useState } from 'react';
import { api } from '../lib/api.js';
import { clockText } from '../lib/format.js';
import LessonVideo from './LessonVideo.jsx';
import Select from './Select.jsx';
import Switch from './Switch.jsx';

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2].map((speed) => ({ value: String(speed), label: `${speed}x` }));
const SPEED_KEY = 'lessonSpeed';
const AUTOPLAY_KEY = 'autoplayNextLesson';
// Seconds. While the video plays, the place is saved about this often.
const SAVE_EVERY = 10;
// A video that was stopped this close to its end starts again.
const END = 5;

const savedSpeed = () => {
  const saved = localStorage.getItem(SPEED_KEY);
  return SPEEDS.some(({ value }) => value === saved) ? saved : '1';
};

// The video of a lesson for an enrolled student. It continues where the student stopped.
// path: the address of the lesson. startAt: the second where the student stopped, or 0.
// autoPlay: whether it starts by itself. onPlace: gets the second that was saved.
// onEnded: called at the end, with true when the next lesson must start by itself.
export default function LessonPlayer({ path, title, startAt, autoPlay, onPlace, onEnded }) {
  const video = useRef(null);
  // The second where the video continued, or 0 when it started from the beginning.
  const [resumed, setResumed] = useState(0);
  const [speed, setSpeed] = useState(savedSpeed);
  const [autoplayNext, setAutoplayNext] = useState(() => localStorage.getItem(AUTOPLAY_KEY) === 'true');
  // The second that the player shows, and the one that the server has.
  const place = useRef(startAt);
  const saved = useRef(startAt);

  // Works also while the page closes, because of keepalive. Without a connection the video just goes on.
  const save = useRef(null);
  save.current = () => {
    const second = Math.floor(place.current);
    if (second === saved.current) return;
    saved.current = second;
    onPlace(second);
    api(`${path}/position`, { method: 'PUT', body: { second }, keepalive: true }).catch(() => {});
  };

  // Another lesson, another page of the website, or a closed or hidden tab.
  useEffect(() => {
    const saveNow = () => save.current();
    const saveHidden = () => document.hidden && saveNow();
    window.addEventListener('pagehide', saveNow);
    document.addEventListener('visibilitychange', saveHidden);
    return () => {
      window.removeEventListener('pagehide', saveNow);
      document.removeEventListener('visibilitychange', saveHidden);
      saveNow();
    };
  }, []);

  useEffect(() => {
    // The browser uses the default one again when it loads the video.
    video.current.defaultPlaybackRate = Number(speed);
    video.current.playbackRate = Number(speed);
    localStorage.setItem(SPEED_KEY, speed);
  }, [speed]);

  function start({ currentTarget }) {
    const second = place.current;
    if (second === 0 || second >= currentTarget.duration - END) return;
    currentTarget.currentTime = second;
    setResumed(second);
  }

  function move({ currentTarget }) {
    // At the end the lesson is done, and it starts again next time.
    if (currentTarget.ended) return;
    // Before the video has jumped to its place, it reports 0.
    if (currentTarget.seeking) return;
    place.current = currentTarget.currentTime;
    if (Math.abs(place.current - saved.current) >= SAVE_EVERY) save.current();
  }

  function end() {
    place.current = 0;
    saved.current = 0;
    onPlace(0);
    onEnded(autoplayNext);
  }

  return (
    <>
      <LessonVideo
        path={`${path}/video`}
        title={title}
        videoRef={video}
        autoPlay={autoPlay}
        onLoadedMetadata={start}
        onTimeUpdate={move}
        onSeeked={move}
        onPause={({ currentTarget }) => !currentTarget.ended && save.current()}
        onRateChange={({ currentTarget }) => {
          // The menu of the browser's own player can also change it.
          const chosen = String(currentTarget.playbackRate);
          if (SPEEDS.some(({ value }) => value === chosen)) setSpeed(chosen);
        }}
        onEnded={end}
      />
      {resumed > 0 && <p className="muted small">The video continues at {clockText(resumed)}, where you stopped.</p>}
      <div className="player-options">
        <Switch
          label="Autoplay next lesson"
          checked={autoplayNext}
          onChange={(value) => {
            setAutoplayNext(value);
            localStorage.setItem(AUTOPLAY_KEY, String(value));
          }}
        />
        <Select label="Speed" options={SPEEDS} value={speed} onChange={(event) => setSpeed(event.target.value)} />
      </div>
    </>
  );
}
