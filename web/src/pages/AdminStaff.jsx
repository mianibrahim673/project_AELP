import { useCallback, useEffect, useState } from 'react';
import Badge from '../components/Badge.jsx';
import Button from '../components/Button.jsx';
import Card from '../components/Card.jsx';
import Field from '../components/Field.jsx';
import LoadState from '../components/LoadState.jsx';
import Select from '../components/Select.jsx';
import { STAFF_ROLES, staffRoleName } from '../config/staff.js';
import { useStaff } from '../context/StaffContext.jsx';
import { api, errorMessage } from '../lib/api.js';
import { momentText } from '../lib/format.js';

const PAGE = '/admin/staff';
const STATUS = {
  invited: { tone: 'gold', label: 'Invited' },
  active: { tone: 'green', label: 'Active' },
  off: { tone: 'neutral', label: 'Turned off' },
};
const NOT_EMAILED = 'The email could not be sent. Try "Send again" later.';

function StaffTable({ people, ownId, onManage }) {
  return (
    <div className="card table-card">
      <table className="table">
        <thead>
          <tr>
            <th scope="col">Name</th>
            <th scope="col">Role</th>
            <th scope="col">Last login</th>
            <th scope="col">Status</th>
            <th scope="col" aria-label="Actions" />
          </tr>
        </thead>
        <tbody>
          {people.map((person) => (
            <tr key={person.id}>
              <td>
                <strong>{person.fullName}</strong>
                <span className="muted small table-note">{person.email}</span>
              </td>
              <td>{staffRoleName(person.role)}</td>
              <td>{person.lastLoginAt ? momentText(person.lastLoginAt) : 'Never'}</td>
              <td>
                <Badge tone={STATUS[person.status].tone}>{STATUS[person.status].label}</Badge>
              </td>
              <td className="table-action">
                {person.id === ownId ? (
                  <span className="muted small">You</span>
                ) : (
                  <Button variant="text" aria-label={`Manage ${person.fullName}`} onClick={() => onManage(person)}>
                    Manage
                  </Button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// Both forms: run(work, notice) sends the request, shows the notice and loads the list again.
function InviteForm({ run, busy, errors }) {
  return (
    <Card title="Invite staff">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const body = Object.fromEntries(new FormData(event.currentTarget));
          run(PAGE, { method: 'POST', body }, `${body.email} is invited. The link works for 48 hours.`);
        }}
      >
        <Field label="Full name" name="fullName" required error={errors.fullName} />
        <Field
          label="Work email"
          name="email"
          type="email"
          required
          hint="It must not have a user account."
          error={errors.email}
        />
        <Select
          label="Role"
          name="role"
          required
          placeholder="Choose a role"
          options={STAFF_ROLES}
          error={errors.role}
        />
        <Button type="submit" disabled={busy}>
          {busy ? 'Please wait...' : 'Send invitation'}
        </Button>
      </form>
    </Card>
  );
}

function ManageForm({ person, run, busy, errors, onClose }) {
  const [role, setRole] = useState(person.role);
  const path = `${PAGE}/${person.id}`;
  const isOn = person.status === 'active';
  const close = (
    <Button variant="text" onClick={onClose}>
      Close
    </Button>
  );

  if (person.status === 'invited') {
    const isOver = !person.invitedUntil || new Date(person.invitedUntil) <= new Date();
    return (
      <Card title={person.fullName}>
        <p className="muted small">
          {isOver ? 'The link has expired.' : `The link works until ${momentText(person.invitedUntil)}.`} A new link
          replaces the old one.
        </p>
        <Button
         
          disabled={busy}
          onClick={() => run(`${path}/invitation`, { method: 'POST' }, `${person.email} got a new link`)}
        >
          Send again
        </Button>
        <Button
          variant="secondary"
         
          disabled={busy}
          onClick={() => run(`${path}/invitation`, { method: 'DELETE' }, `The invitation of ${person.email} is cancelled`)}
        >
          Cancel invitation
        </Button>
        {close}
      </Card>
    );
  }

  return (
    <Card title={person.fullName}>
      <p className="muted small">Both changes log this person out everywhere.</p>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          run(`${path}/role`, { method: 'PUT', body: { role } }, `${person.fullName} is now ${staffRoleName(role)}`);
        }}
      >
        <Select
          label="Role"
          name="role"
          options={STAFF_ROLES}
          value={role}
          error={errors.role}
          onChange={(event) => setRole(event.target.value)}
        />
        <Button type="submit" disabled={busy || role === person.role}>
          Save role
        </Button>
      </form>
      <Button
        variant="secondary"
       
        disabled={busy}
        onClick={() =>
          run(
            `${path}/status`,
            { method: 'PUT', body: { isOn: !isOn } },
            `The account of ${person.fullName} is turned ${isOn ? 'off' : 'on'}`,
          )
        }
      >
        {isOn ? 'Turn account off' : 'Turn account on'}
      </Button>
      {close}
    </Card>
  );
}

export default function AdminStaff() {
  const { staff: me } = useStaff();
  // null until loaded.
  const [people, setPeople] = useState(null);
  const [message, setMessage] = useState('');
  const [notice, setNotice] = useState('');
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  // What the card shows. A new number gives it a new key, so it starts empty again.
  const [open, setOpen] = useState({ number: 0, person: null });

  const load = useCallback(async () => {
    try {
      setPeople((await api(PAGE)).staff);
    } catch (error) {
      setMessage(errorMessage(error));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function show(person) {
    setMessage('');
    setErrors({});
    setOpen(({ number }) => ({ number: number + 1, person }));
  }

  async function run(path, options, text) {
    setErrors({});
    setMessage('');
    setNotice('');
    setBusy(true);
    try {
      const result = await api(path, options);
      show(null);
      if (result.emailed === false) setMessage(NOT_EMAILED);
      else setNotice(text);
      await load();
    } catch (error) {
      setErrors(error.fields ?? {});
      setMessage(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  const form = { run, busy, errors };
  return (
    <>
      <div className="page-header">
        <div>
          <h1>Staff</h1>
          <p className="muted">Everyone who can work on the platform.</p>
        </div>
      </div>
      {people && message && (
        <p className="form-error" role="alert">
          {message}
        </p>
      )}
      <p className="form-success" role="status">
        {notice}
      </p>
      {people ? (
        <div className="stack">
          {open.person ? (
            <ManageForm key={open.number} person={open.person} onClose={() => show(null)} {...form} />
          ) : (
            <InviteForm key={open.number} {...form} />
          )}
          <StaffTable
            people={people}
            ownId={me.id}
            onManage={(person) => {
              setNotice('');
              show(person);
              // The card is above the table.
              window.scrollTo(0, 0);
            }}
          />
        </div>
      ) : (
        <LoadState
          message={message}
          onRetry={() => {
            setMessage('');
            load();
          }}
        />
      )}
    </>
  );
}
