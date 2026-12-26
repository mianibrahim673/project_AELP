import { Heart } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { api, errorMessage } from '../lib/api.js';
import Button from './Button.jsx';

// Saves the course for later, or takes it out again.
function StudentButton({ courseId }) {
  // null until loaded.
  const [inWishlist, setInWishlist] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setInWishlist(null);
    setMessage('');
    api(`/student/courses/${courseId}/state`, { signal: controller.signal })
      .then((state) => setInWishlist(state.inWishlist))
      .catch((error) => {
        if (!controller.signal.aborted) setMessage(errorMessage(error));
      });
    return () => controller.abort();
  }, [courseId]);

  async function toggle() {
    setMessage('');
    setBusy(true);
    try {
      const method = inWishlist ? 'DELETE' : 'PUT';
      setInWishlist((await api(`/student/wishlist/${courseId}`, { method })).inWishlist);
    } catch (error) {
      setMessage(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Button variant="secondary" className="button-block" disabled={busy || inWishlist === null} onClick={toggle}>
        <Heart size={18} aria-hidden="true" fill={inWishlist ? 'currentColor' : 'none'} />
        {inWishlist ? 'Remove from wishlist' : 'Add to wishlist'}
      </Button>
      {message && (
        <p className="form-error small" role="alert">
          {message}
        </p>
      )}
    </>
  );
}

export default function WishlistButton({ courseId }) {
  const { status, user } = useAuth();
  const { pathname } = useLocation();
  if (status !== 'ready') return null;
  if (user) return user.roles.includes('student') ? <StudentButton courseId={courseId} /> : null;
  return (
    <p className="muted small">
      <Link to="/login" state={{ from: pathname }} className="text-link">
        Log in
      </Link>{' '}
      or{' '}
      <Link to="/signup" className="text-link">
        sign up
      </Link>{' '}
      to save this course for later.
    </p>
  );
}
