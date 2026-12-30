import { useEffect, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { api, errorMessage } from '../lib/api.js';
import Button from './Button.jsx';
import Card from './Card.jsx';
import CourseCard from './CourseCard.jsx';
import CourseFilters from './CourseFilters.jsx';
import Field from './Field.jsx';
import LoadState from './LoadState.jsx';

// What the address can have. See validators/catalog.js on the server.
const FILTERS = ['category', 'level', 'price', 'rating'];
const NOTHING = { courses: null, total: 0, hasMore: false, page: 0 };

// Only what was chosen, always in the same order.
const toQuery = (choices) =>
  new URLSearchParams(['q', ...FILTERS].filter((name) => choices[name]).map((name) => [name, choices[name]])).toString();

function emptyText({ rating }, isFiltered) {
  if (rating) return 'Only courses with ratings can match this rating. Try “Any rating”.';
  return isFiltered ? 'Try another word, or fewer filters.' : 'Try another word, or fewer words.';
}

const countText = (total, q) => `${total} ${total === 1 ? 'course' : 'courses'}${q ? ` for “${q}”` : ''}`;

// The search, the filters and the published courses. The address has all choices, so the back button
// and a shared link keep them.
// base: the address of the page.
// enrolled: the courses of the student with { id, done, total }, or nothing.
export default function CourseBrowser({ base, enrolled = [] }) {
  const { search: address } = useLocation();
  const [params, setParams] = useSearchParams();
  const q = (params.get('q') ?? '').trim();
  const [text, setText] = useState(q);
  const filters = Object.fromEntries(FILTERS.map((name) => [name, params.get(name) ?? '']));
  const isFiltered = Object.values(filters).some(Boolean);
  // The choices as one text, so it only changes when a choice changes.
  const query = toQuery({ q, ...filters });
  // What is shown. courses is null until loaded.
  const [found, setFound] = useState(NOTHING);
  // What to load. A new search starts at page 1, and "Show more" adds the next page.
  const [wanted, setWanted] = useState({ query, page: 1 });
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  // The address can also change without the form, for example with the back button.
  useEffect(() => {
    setText(q);
  }, [q]);

  useEffect(() => {
    setWanted((current) => (current.query === query ? current : { query, page: 1 }));
  }, [query]);

  useEffect(() => {
    // Stops an older search, so its late answer never replaces a newer one.
    const controller = new AbortController();
    const { signal } = controller;
    const { page } = wanted;
    setMessage('');
    setBusy(true);
    if (page === 1) setFound(NOTHING);
    api(`/courses?${wanted.query}&page=${page}`, { signal })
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

  const progressOf = (id) => {
    const own = enrolled.find((one) => one.id === id);
    return own && { done: own.done.length, total: own.total };
  };

  const retry = () => setWanted((current) => ({ ...current }));

  // Puts the new choices in the address. The others stay.
  function choose(changes) {
    const next = toQuery({ q, ...filters, ...changes });
    if (next === query) retry();
    else setParams(next);
  }

  function search() {
    const next = text.trim();
    setText(next);
    choose({ q: next });
  }

  function showAll() {
    setText('');
    setParams({});
  }

  return (
    <>
      <div className="card browse-tools">
        <form
          role="search"
          className="search-form"
          onSubmit={(event) => {
            event.preventDefault();
            search();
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

        <CourseFilters filters={filters} onChange={choose} />
      </div>

      <p className="muted" role="status">
        {found.courses && countText(found.total, q)}
      </p>
      {!found.courses && <LoadState message={message} onRetry={retry} />}
      {found.courses?.length === 0 && (
        <Card title={query ? 'No courses found' : 'No courses yet'}>
          <p className="muted">
            {query ? emptyText(filters, isFiltered) : 'Courses appear here when they are published.'}
          </p>
          {query && (
            <Button variant="secondary" onClick={showAll}>
              Show all courses
            </Button>
          )}
        </Card>
      )}
      {found.courses?.length > 0 && (
        <ul className="course-grid">
          {found.courses.map((course) => (
            <CourseCard key={course.id} course={course} base={base} search={address} progress={progressOf(course.id)} />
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
          onClick={() => setWanted({ query, page: found.page + 1 })}
        >
          Show more
        </Button>
      )}
    </>
  );
}
