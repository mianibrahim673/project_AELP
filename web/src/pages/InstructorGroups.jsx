import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Button from '../components/Button.jsx';
import Card from '../components/Card.jsx';
import Field from '../components/Field.jsx';
import LoadState from '../components/LoadState.jsx';
import Modal from '../components/Modal.jsx';
import Select from '../components/Select.jsx';
import { api, errorMessage } from '../lib/api.js';
import { hasWords } from '../lib/search.js';

const PAGE_SIZE = 50;

const countText = (count) => `${count} ${count === 1 ? 'student' : 'students'}`;

// Adds a group, or renames the given one.
function GroupDialog({ path, group, onClose, onSaved }) {
  const [name, setName] = useState(group?.name ?? '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function save(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const options = { method: group ? 'PUT' : 'POST', body: { name } };
      onSaved(await api(group ? `${path}/${group.id}` : path, options));
    } catch (problem) {
      setError(problem.fields?.name ?? errorMessage(problem));
      setBusy(false);
    }
  }

  return (
    <Modal title={group ? 'Rename group' : 'Add a group'} onClose={onClose}>
      <form onSubmit={save}>
        <Field
          label="Group name"
          hint="The students of the group see this name."
          required
          minLength={2}
          maxLength={40}
          placeholder="Evening group"
          value={name}
          error={error}
          onChange={(event) => setName(event.target.value)}
        />
        <Button type="submit" disabled={busy}>
          {busy ? 'Please wait...' : 'Save group'}
        </Button>
      </form>
    </Modal>
  );
}

// The groups of one course, and who is in which one.
export default function InstructorGroups() {
  const { id } = useParams();
  const coursePath = `/instructor/courses/${id}`;
  // { course, students, groups }, or null until loaded.
  const [data, setData] = useState(null);
  const [message, setMessage] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState('');
  const [shown, setShown] = useState(PAGE_SIZE);
  // { group } while the dialog is open. group: null for a new one.
  const [open, setOpen] = useState(null);

  const load = useCallback(async () => {
    setData(null);
    setMessage('');
    try {
      setData(await api(`${coursePath}/students`));
    } catch (error) {
      setMessage(errorMessage(error));
    }
  }, [coursePath]);

  useEffect(() => {
    load();
  }, [load]);

  async function change(path, options, text) {
    setMessage('');
    setNotice('');
    setBusy(true);
    try {
      setData(await api(`${coursePath}${path}`, options));
      setNotice(text);
    } catch (error) {
      setMessage(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  const back = (
    <p>
      <Link to={`${coursePath}/students`} className="text-link">
        Back to student progress
      </Link>
    </p>
  );
  if (!data) {
    return (
      <>
        {back}
        <h1>Groups</h1>
        <LoadState message={message} onRetry={load} />
      </>
    );
  }

  const { course, students, groups } = data;
  const found = students.filter(({ name }) => hasWords(name, search));
  const options = [{ value: '', label: 'No group' }, ...groups.map(({ id: value, name }) => ({ value, label: name }))];

  return (
    <>
      {back}
      <h1>Groups</h1>
      <p className="muted">
        {course.title}. Plan a live class for one group, or for everyone in the course.
      </p>
      {message && (
        <p className="form-error" role="alert">
          {message}
        </p>
      )}
      <p className="form-success" role="status">
        {notice}
      </p>
      <div className="work-layout">
        <Card title="Groups of this course">
          {groups.length === 0 && <p className="muted">No groups yet. All live classes are for everyone.</p>}
          <ul className="status-list">
            {groups.map((group) => (
              <li key={group.id}>
                <div className="resource-name">
                  <strong>{group.name}</strong>
                  <span className="muted small table-note">
                    {countText(students.filter((student) => student.group === group.id).length)}
                  </span>
                </div>
                <div className="header-actions">
                  <Button variant="text" aria-label={`Rename ${group.name}`} onClick={() => setOpen({ group })}>
                    Rename
                  </Button>
                  <Button
                    variant="text"
                    disabled={busy}
                    aria-label={`Delete ${group.name}`}
                    onClick={() => change(`/groups/${group.id}`, { method: 'DELETE' }, 'The group is deleted')}
                  >
                    Delete
                  </Button>
                </div>
              </li>
            ))}
          </ul>
          <Button variant="secondary" className="card-button" onClick={() => setOpen({ group: null })}>
            Add group
          </Button>
        </Card>

        <Card title="Students">
          {groups.length === 0 || students.length === 0 ? (
            <p className="muted">
              {students.length === 0
                ? 'Nobody is enrolled in this course yet.'
                : 'Add a group first. Then choose here who is in it.'}
            </p>
          ) : (
            <>
              <p className="muted small">A student can be in one group. Your choice is saved at once.</p>
              <Field
                label="Search students"
                type="search"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setShown(PAGE_SIZE);
                }}
              />
              {found.length === 0 && <p className="muted">No student has this name.</p>}
              {found.slice(0, shown).map((student) => (
                <Select
                  key={student.id}
                  label={student.name}
                  options={options}
                  value={student.group ?? ''}
                  disabled={busy}
                  onChange={({ target }) =>
                    change(
                      `/students/${student.id}/group`,
                      { method: 'PUT', body: { group: target.value } },
                      `The group of ${student.name} is saved`,
                    )
                  }
                />
              ))}
              {found.length > shown && (
                <Button variant="secondary" onClick={() => setShown(shown + PAGE_SIZE)}>
                  Show more
                </Button>
              )}
            </>
          )}
        </Card>
      </div>
      {open && (
        <GroupDialog
          path={`${coursePath}/groups`}
          group={open.group}
          onClose={() => setOpen(null)}
          onSaved={(saved) => {
            setData(saved);
            setOpen(null);
            setMessage('');
            setNotice('The group is saved');
          }}
        />
      )}
    </>
  );
}
