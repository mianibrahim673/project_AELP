import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { api, errorMessage } from '../lib/api.js';
import Button from './Button.jsx';
import LoadState from './LoadState.jsx';
import WishlistButton from './WishlistButton.jsx';

function StudentActions({ course }) {
  const navigate = useNavigate();
  // { enrolled, inWishlist }, or null until loaded.
  const [state, setState] = useState(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const learnPath = `/student/learning/${course.id}`;

  const load = useCallback(
    async (signal) => {
      setState(null);
      setMessage('');
      try {
        const loaded = await api(`/student/courses/${course.id}/state`, { signal });
        if (!signal?.aborted) setState(loaded);
      } catch (error) {
        if (!signal?.aborted) setMessage(errorMessage(error));
      }
    },
    [course.id],
  );

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

  async function enroll() {
    setMessage('');
    setBusy(true);
    try {
      await api(`/student/courses/${course.id}/enroll`, { method: 'POST' });
      navigate(learnPath, { state: { notice: 'You are enrolled. Enjoy the course!' } });
    } catch (error) {
      setMessage(errorMessage(error));
      setBusy(false);
    }
  }

  if (!state) return <LoadState message={message} onRetry={() => load()} />;
  if (state.enrolled) {
    return (
      <>
        <p className="form-success">You are enrolled in this course.</p>
        <Button to={learnPath} className="button-block">
          Go to course
        </Button>
      </>
    );
  }
  return (
    <div className="course-actions">
      {course.price === 0 ? (
        <Button className="button-block" disabled={busy} onClick={enroll}>
          {busy ? 'Please wait...' : 'Enroll now'}
        </Button>
      ) : (
        <Button className="button-block" to={`/student/courses/${course.id}/checkout`}>
          Enroll now
        </Button>
      )}
      {message && (
        <p className="form-error small" role="alert">
          {message}
        </p>
      )}
      <WishlistButton
        courseId={course.id}
        inWishlist={state.inWishlist}
        onChange={(inWishlist) => setState((current) => ({ ...current, inWishlist }))}
      />
    </div>
  );
}

// What a user can do with a published course. It depends on who looks at it.
export default function CourseActions({ course }) {
  const { status, user } = useAuth();
  const { pathname } = useLocation();
  if (status !== 'ready') return null;
  if (user) {
    if (user.roles.includes('student')) return <StudentActions course={course} />;
    return <p className="muted small">Only a student account can enroll.</p>;
  }
  return (
    <p className="muted small">
      <Link to="/login" state={{ from: pathname }} className="text-link">
        Log in
      </Link>{' '}
      or{' '}
      <Link to="/signup" className="text-link">
        sign up
      </Link>{' '}
      as a student to enroll.
    </p>
  );
}
