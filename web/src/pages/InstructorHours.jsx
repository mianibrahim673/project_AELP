import Card from '../components/Card.jsx';
import Field from '../components/Field.jsx';
import Switch from '../components/Switch.jsx';
import { WEEKDAYS } from '../config/weekdays.js';
import { PROFILE_FORM_ID } from '../layouts/ProfilePage.jsx';

const FIRST_HOURS = { from: '18:00', to: '20:00' };

// The tab "Weekly hours" of the instructor's profile page.
// profile: the result of useProfile for the hours.
export default function InstructorHours({ profile }) {
  const { form, errors, saving, change, save } = profile;
  const { hours } = form;

  const replace = (day, changes) =>
    change(
      'hours',
      hours.map((one) => (one.day === day ? { ...one, ...changes } : one)),
    );
  const turn = (day, isOn) =>
    change('hours', isOn ? [...hours, { day, ...FIRST_HOURS }] : hours.filter((one) => one.day !== day));

  return (
    <Card title="Your week">
      <p className="muted">
        All times are in Pakistan time. Students can read these hours, but they cannot book a time here. A day that is off is
        not shown.
      </p>
      <form id={PROFILE_FORM_ID} onSubmit={save}>
        <fieldset className="plain-fieldset" disabled={saving}>
          {WEEKDAYS.map(({ value, label }) => {
            const one = hours.find(({ day }) => day === value);
            const time = (name, text) => (
              <Field
                label={text}
                aria-label={`${label}, ${text}`}
                type="time"
                required
                value={one[name]}
                error={name === 'to' ? errors[value] : undefined}
                onChange={(event) => replace(value, { [name]: event.target.value })}
              />
            );
            return (
              <div key={value} className="day-row">
                <Switch label={label} checked={Boolean(one)} onChange={(isOn) => turn(value, isOn)} />
                {one && (
                  <div className="form-grid">
                    {time('from', 'From')}
                    {time('to', 'To')}
                  </div>
                )}
              </div>
            );
          })}
        </fieldset>
      </form>
    </Card>
  );
}
