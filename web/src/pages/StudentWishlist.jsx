import { useCallback, useEffect, useState } from 'react';
import Button from '../components/Button.jsx';
import Card from '../components/Card.jsx';
import CourseCard from '../components/CourseCard.jsx';
import LearningHeader from '../components/LearningHeader.jsx';
import LoadState from '../components/LoadState.jsx';
import { api, errorMessage } from '../lib/api.js';

export default function StudentWishlist() {
  // { courses, hidden }, or null until loaded.
  const [wishlist, setWishlist] = useState(null);
  const [message, setMessage] = useState('');
  const [notice, setNotice] = useState('');
  // The id of the course that is being removed, or null.
  const [removing, setRemoving] = useState(null);

  const load = useCallback(async () => {
    setMessage('');
    try {
      setWishlist(await api('/student/wishlist'));
    } catch (error) {
      setMessage(errorMessage(error));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function remove({ id, title }) {
    setMessage('');
    setNotice('');
    setRemoving(id);
    try {
      await api(`/student/wishlist/${id}`, { method: 'DELETE' });
      setWishlist((current) => ({ ...current, courses: current.courses.filter((course) => course.id !== id) }));
      setNotice(`“${title}” is removed from your wishlist`);
    } catch (error) {
      setMessage(errorMessage(error));
    } finally {
      setRemoving(null);
    }
  }

  return (
    <>
      <LearningHeader />
      <p className="form-success" role="status">
        {notice}
      </p>
      {!wishlist && <LoadState message={message} onRetry={load} />}
      {wishlist && message && (
        <p className="form-error" role="alert">
          {message}
        </p>
      )}
      {wishlist?.hidden > 0 && (
        <p className="muted small">
          {wishlist.hidden === 1 ? 'One saved course is' : `${wishlist.hidden} saved courses are`} not available now.{' '}
          {wishlist.hidden === 1 ? 'It is' : 'They are'} shown here again after the instructor publishes the course.
        </p>
      )}
      {wishlist?.courses.length === 0 && (
        <Card title={wishlist.hidden > 0 ? 'No course is available now' : 'No saved courses'}>
          <p className="muted">Open a course and choose “Add to wishlist” to find it here again.</p>
          <Button to="/student/courses">Browse courses</Button>
        </Card>
      )}
      {wishlist?.courses.length > 0 && (
        <ul className="course-grid">
          {wishlist.courses.map((course) => (
            <CourseCard key={course.id} course={course} base="/student/courses">
              <Button
                variant="secondary"
                disabled={removing !== null}
                aria-label={`Remove ${course.title}`}
                onClick={() => remove(course)}
              >
                Remove
              </Button>
            </CourseCard>
          ))}
        </ul>
      )}
    </>
  );
}
