import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Card from '../components/Card.jsx';
import CourseFiles from '../components/CourseFiles.jsx';
import Field from '../components/Field.jsx';
import LoadState from '../components/LoadState.jsx';
import Select from '../components/Select.jsx';
import { api, errorMessage } from '../lib/api.js';

// Every file of a course of an enrolled student, in one place.
export default function LearnFiles() {
  const { id } = useParams();
  // null until loaded.
  const [course, setCourse] = useState(null);
  const [message, setMessage] = useState('');
  const [search, setSearch] = useState('');
  const [type, setType] = useState('');
  const path = `/student/learning/${id}`;

  const load = useCallback(async () => {
    setCourse(null);
    setMessage('');
    try {
      setCourse((await api(path)).course);
    } catch (error) {
      setMessage(errorMessage(error));
    }
  }, [path]);

  useEffect(() => {
    load();
  }, [load]);

  const { sections = [], resources = [] } = course ?? {};
  const types = [...new Set(resources.map((file) => file.type))].sort();
  const words = search.trim().toLowerCase();
  const found = resources.filter(
    (file) => (!type || file.type === type) && `${file.title} ${file.name}`.toLowerCase().includes(words),
  );
  const groups = [
    // A file without a section, also when its section was removed.
    { id: 'course', title: 'Whole course', files: found.filter((file) => !sections.some((one) => one.id === file.section)) },
    ...sections.map((section) => ({ ...section, files: found.filter((file) => file.section === section.id) })),
  ].filter(({ files }) => files.length > 0);

  return (
    <>
      <p>
        <Link to={path} className="text-link">
          Back to the course
        </Link>
      </p>
      <h1>Course files</h1>
      <p className="muted">{course?.title}</p>
      {!course && <LoadState message={message} onRetry={load} />}
      {course && resources.length === 0 && (
        <Card title="No files yet">
          <p className="muted">Your instructor has not added files to this course.</p>
        </Card>
      )}
      {resources.length > 0 && (
        <>
          <div className="filter-row">
            <Field label="Search files" type="search" value={search} onChange={(event) => setSearch(event.target.value)} />
            <Select
              label="Type"
              placeholder="All types"
              options={types.map((value) => ({ value, label: value.toUpperCase() }))}
              value={type}
              onChange={(event) => setType(event.target.value)}
            />
          </div>
          <p className="muted small" role="status">
            {found.length === 1 ? '1 file' : `${found.length} files`}
          </p>
          <div className="stack">
            {groups.map((group) => (
              <Card key={group.id} title={group.title}>
                <CourseFiles files={group.files} path={path} />
              </Card>
            ))}
            {found.length === 0 && (
              <Card title="Nothing found">
                <p className="muted">Try another word or another type.</p>
              </Card>
            )}
          </div>
        </>
      )}
    </>
  );
}
