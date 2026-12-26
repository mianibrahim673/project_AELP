import { Circle, CircleCheck } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Button from '../components/Button.jsx';
import Card from '../components/Card.jsx';
import Field from '../components/Field.jsx';
import LoadState from '../components/LoadState.jsx';
import ReviewNotice from '../components/ReviewNotice.jsx';
import StepBar from '../components/StepBar.jsx';
import { COURSE_STEPS } from '../config/courses.js';
import { api, errorMessage } from '../lib/api.js';
import { rupees, today } from '../lib/format.js';
import { useLeaveWarning } from '../lib/useLeaveWarning.jsx';

const PAGE = '/instructor/courses';
const FORM_ID = 'price-form';
const CHOICES = [
  { value: 'paid', label: 'Paid course', summary: 'Set one price for full access' },
  { value: 'free', label: 'Free course', summary: 'Anyone can enroll' },
];

// In the course, null is "not chosen yet" and 0 is "free".
function toForm({ price, publishOn }) {
  const choice = { null: '', 0: 'free' }[price] ?? 'paid';
  return { choice, price: choice === 'paid' ? String(price) : '', publishOn: publishOn ?? '' };
}

// The typed price counts only for a paid course.
const paidPrice = ({ choice, price }) => (choice === 'paid' ? price : '');
const same = (a, b) => a.choice === b.choice && paidPrice(a) === paidPrice(b) && a.publishOn === b.publishOn;

function toBody(form) {
  const price = { paid: Number(form.price), free: 0 }[form.choice] ?? null;
  return { price, publishOn: form.publishOn };
}

// The platform's part and the instructor's part of what one student pays.
function Fee({ price, rules }) {
  const valid = Number.isInteger(price) && price >= rules.minPrice && price <= rules.maxPrice;
  const fee = Math.round((price * rules.feePercent) / 100);
  return (
    <>
      <dl className="fee-lines">
        <div>
          <dt>Platform fee (example {rules.feePercent}%)</dt>
          <dd>{valid ? rupees(fee) : '-'}</dd>
        </div>
        <div>
          <dt>You receive per student</dt>
          <dd className="fee-receive">{valid ? rupees(price - fee) : '-'}</dd>
        </div>
      </dl>
      <p className="muted small">The fee is only an example. No real payment is taken.</p>
    </>
  );
}

function Checklist({ items }) {
  return (
    <Card title="Before you publish">
      <ul className="checklist">
        {items.map(({ label, need, done }) => (
          <li key={label} className={done ? 'done' : undefined}>
            {done ? (
              <CircleCheck size={20} aria-label="Done:" role="img" />
            ) : (
              <Circle size={20} aria-label="Still needed:" role="img" />
            )}
            <span>
              {label}
              {!done && need !== label && <span className="muted small table-note">{need}</span>}
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

// Step 4 of a course.
export default function CoursePrice() {
  const { id } = useParams();
  // What the server has. null until loaded.
  const [course, setCourse] = useState(null);
  const [rules, setRules] = useState(null);
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const unsaved = course !== null && !same(form, toForm(course));
  const { dialog: leaveDialog } = useLeaveWarning(unsaved);

  function show(loaded) {
    setCourse(loaded);
    setForm(toForm(loaded));
  }

  const load = useCallback(async () => {
    setMessage('');
    setCourse(null);
    try {
      const result = await api(`${PAGE}/${id}`);
      setRules(result.priceRules);
      show(result.course);
    } catch (error) {
      setMessage(errorMessage(error));
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  function change(name, value) {
    setForm((current) => ({ ...current, [name]: value }));
    setNotice('');
  }

  // Sends one request and shows the course that comes back.
  async function send(path, options, done) {
    setErrors({});
    setMessage('');
    setNotice('');
    setBusy(true);
    try {
      show((await api(`${PAGE}/${id}${path}`, options)).course);
      setNotice(done);
    } catch (error) {
      setErrors(error.fields ?? {});
      setMessage(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  function save(event) {
    event.preventDefault();
    const done = course.status === 'draft' ? 'Your draft is saved' : 'The new price is saved. New students pay it from now on.';
    send('/price', { method: 'PUT', body: toBody(form) }, done);
  }

  const back = (
    <p>
      <Link to={PAGE} className="text-link">
        Back to my courses
      </Link>
    </p>
  );

  if (!course) {
    return (
      <>
        {back}
        <h1>Price and publish</h1>
        <LoadState message={message} onRetry={load} />
      </>
    );
  }

  const isDraft = course.status === 'draft';
  const isPublished = course.status === 'published';
  const complete = course.checklist.every(({ done }) => done);

  // Why the course cannot be submitted now, or empty.
  let reason = '';
  if (unsaved) reason = 'Save your changes before you submit the course.';
  else if (!complete) reason = 'You can submit the course when everything under “Before you publish” is done.';

  return (
    <>
      {back}
      <div className="page-header">
        <div>
          <h1>Price and publish</h1>
          <p className="muted">
            Step 4 of {COURSE_STEPS.length}: {course.title}
          </p>
        </div>
        {isPublished && (
          <Button type="submit" form={FORM_ID} disabled={busy || !unsaved}>
            {busy ? 'Please wait...' : 'Save price'}
          </Button>
        )}
        {isDraft && (
          <div className="header-actions">
            <Button type="submit" form={FORM_ID} variant="secondary" disabled={busy}>
              {busy ? 'Please wait...' : 'Save draft'}
            </Button>
            <Button
              disabled={busy || Boolean(reason)}
              aria-describedby="submit-reason"
              onClick={() => send('/submit', { method: 'POST' }, 'Your course is sent for review')}
            >
              Submit for review
            </Button>
          </div>
        )}
      </div>

      <StepBar label="Steps of a course" steps={COURSE_STEPS} current={3} base={`${PAGE}/${id}`} />

      {message && (
        <p className="form-error" role="alert">
          {message}
        </p>
      )}
      <p className="form-success" role="status">
        {notice}
      </p>
      {isDraft && (
        <p id="submit-reason" className="muted small">
          {reason}
        </p>
      )}
      <ReviewNotice
        course={course}
        onChange={(changed) => {
          show(changed);
          setNotice('Your course is a draft again');
        }}
      />

      <div className="side-layout">
        <Card title="Course price">
          <form id={FORM_ID} onSubmit={save}>
            <fieldset className="plain-fieldset" disabled={!isDraft && !isPublished}>
              <div className="form-grid price-choices" role="radiogroup" aria-label="Course price">
                {CHOICES.map(({ value, label, summary }) => (
                  <label key={value} className="role-card">
                    <span className="role-text">
                      <strong>{label}</strong>
                      <span className="muted">{summary}</span>
                    </span>
                    <input
                      type="radio"
                      name="choice"
                      value={value}
                      checked={form.choice === value}
                      onChange={() => change('choice', value)}
                    />
                  </label>
                ))}
              </div>
              {errors.price && form.choice !== 'paid' && <p className="field-error">{errors.price}</p>}
              <div className="form-grid">
                {form.choice === 'paid' && (
                  <Field
                    label="Price in rupees"
                    name="price"
                    type="number"
                    required
                    min={rules.minPrice}
                    max={rules.maxPrice}
                    step={1}
                    placeholder="3500"
                    hint={`From ${rupees(rules.minPrice)} to ${rupees(rules.maxPrice)}`}
                    value={form.price}
                    error={errors.price}
                    onChange={(event) => change('price', event.target.value)}
                  />
                )}
                {!isPublished && (
                  <Field
                    label="Publish on"
                    name="publishOn"
                    type="date"
                    // A saved day may stay after it has passed.
                    min={[course.publishOn, today()].filter(Boolean).sort()[0]}
                    max="9999-12-31"
                    hint="Optional. Leave it empty to publish right after the review."
                    value={form.publishOn}
                    error={errors.publishOn}
                    onChange={(event) => change('publishOn', event.target.value)}
                  />
                )}
              </div>
              {form.choice === 'paid' && <Fee price={Number(form.price)} rules={rules} />}
            </fieldset>
          </form>
        </Card>

        {!isPublished && <Checklist items={course.checklist} />}
      </div>

      {leaveDialog}
    </>
  );
}
