import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api, errorMessage } from '../lib/api.js';
import Button from './Button.jsx';
import Card from './Card.jsx';
import CourseCard from './CourseCard.jsx';
import Field from './Field.jsx';
import LoadState from './LoadState.jsx';

const NOTHING = { courses: null, total: 0, hasMore: false, page: 0 };

const countText = (total, q) => `${total} ${total === 1 ? 'course' : 'courses'}${q ? ` for “${q}”` : ''}`;

// The search and the published courses. The search is in the address, so the back button and a
// shared link keep it.
export default function CourseBrowser() {
  const [params, setParams] = useSearchParams();
  const q = (params.get('q') ?? '').trim();
  const [text, setText] = useState(q);
  // What is shown. courses is null until loaded.
  const [found, setFound] = useState(NOTHING);
  // What to load. A new search starts at page 1, and "Show more" adds the next page.
  const [wanted, setWanted] = useState({ q, page: 1 });
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  // The address can also change without the form, for example with the back button.
  useEffect(() => {
    setText(q);
    setWanted((current) => (current.q === q ? current : { q, page: 1 }));
  }, [q]);

  useEffect(() => {
    // Stops an older search, so its late answer never replaces a newer one.
    const controller = new AbortController();
    const { signal } = controller;
    const { page } = wanted;
    setMessage('');
    setBusy(true);
    if (page === 1) setFound(NOTHING);
    api(`/courses?${new URLSearchParams({ q: wanted.q, page })}`, { signal })
      .then(({ courses, total, hasMore }) => {
        if (signal.aborted) return;
        setFound((current) => {
          // A course that was published in the meantime moves the others to the next page.
          const known = new Set((page === 1 ? [] : current.courses).map(({ id }) => id));
          const added = courses.filter(({ id }) => !known.has(id));
          return { courses: page === 1 ? added : [...current.courses, ...added], total, hasMore, page };
        });
        setBusy(false);
      })
      .catch((error) => {
        if (signal.aborted) return;
        setMessage(errorMessage(error));
        setBusy(false);
      });
    return () => controller.abort();
  }, [wanted]);

  const retry = () => setWanted((current) => ({ ...current }));

  function search(value) {
    const next = value.trim();
    setText(next);
    if (next === q) retry();
    else setParams(next ? { q: next } : {});
  }

  return (
    <>
      <form
        role="search"
        className="search-form"
        onSubmit={(event) => {
          event.preventDefault();
          search(text);
        }}
      >
        <Field
          label="Search courses"
          type="search"
          name="q"
          maxLength={100}
          placeholder="Search by title, topic or instructor"
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
        <Button type="submit">Search</Button>
      </form>

      <p className="muted" role="status">
        {found.courses && countText(found.total, wanted.q)}
      </p>
      {!found.courses && <LoadState message={message} onRetry={retry} />}
      {found.courses?.length === 0 && (
        <Card title={wanted.q ? 'No courses found' : 'No courses yet'}>
          <p className="muted">
            {wanted.q ? 'Try another word, or fewer words.' : 'Courses appear here when they are published.'}
          </p>
          {wanted.q && (
            <Button variant="secondary" onClick={() => search('')}>
              Show all courses
            </Button>
          )}
        </Card>
      )}
      {found.courses?.length > 0 && (
        <ul className="course-grid">
          {found.courses.map((course) => (
            <CourseCard key={course.id} course={course} />
          ))}
        </ul>
      )}
      {found.courses && message && (
        <p className="form-error" role="alert">
          {message}
        </p>
      )}
      {found.hasMore && (
        <Button
          variant="secondary"
          disabled={busy}
          onClick={() => setWanted({ q: wanted.q, page: found.page + 1 })}
        >
          Show more
        </Button>
      )}
    </>
  );
}
