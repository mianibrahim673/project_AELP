import { useState } from 'react';
import Badge from '../components/Badge.jsx';
import Button from '../components/Button.jsx';
import Card from '../components/Card.jsx';
import Field from '../components/Field.jsx';
import FreelancerCard from '../components/FreelancerCard.jsx';
import Modal from '../components/Modal.jsx';
import Select from '../components/Select.jsx';
import TextArea from '../components/TextArea.jsx';
import { AVAILABILITY, MAX_RATE, MIN_RATE } from '../config/freelancing.js';
import { LANGUAGES } from '../config/languages.js';
import ProfilePage, { PROFILE_FORM_ID } from '../layouts/ProfilePage.jsx';
import { rupees } from '../lib/format.js';
import { useProfile } from '../lib/useProfile.js';

const FIELDS = ['fullName', 'title', 'overview', 'hourlyRate', 'availability', 'city', 'language'];
const MAX_OVERVIEW = 1000;
const toOptions = (values) => values.map((value) => ({ value, label: value }));

export default function FreelancerProfile() {
  const profile = useProfile('freelancer', FIELDS);
  const { form, errors, field, change, save } = profile;
  const [previewing, setPreviewing] = useState(false);

  return (
    <>
      <ProfilePage
        title="Freelancer profile"
        text="Clients see this when they search."
        profile={profile}
        summary={({ title }) => (
          <>
            <p className="muted">{title || 'Freelancer'}</p>
            {/* Nobody checks identities yet, so this is the same for everyone. */}
            <Badge>Identity not verified</Badge>
          </>
        )}
        actions={
          <Button variant="secondary" onClick={() => setPreviewing(true)}>
            Preview
          </Button>
        }
      >
        {() => (
          <Card title="About you">
            <form id={PROFILE_FORM_ID} onSubmit={save} className="form-grid">
              <Field
                label="Full name"
                autoComplete="name"
                required
                minLength={2}
                maxLength={80}
                {...field('fullName')}
              />
              <Field
                label="Professional title"
                placeholder="React developer"
                required
                minLength={3}
                maxLength={80}
                {...field('title')}
              />
              <div className="form-wide">
                <TextArea
                  label="Overview"
                  rows={6}
                  required
                  minLength={20}
                  maxLength={MAX_OVERVIEW}
                  hint={`20 to ${MAX_OVERVIEW} characters. ${form.overview.length} used.`}
                  {...field('overview')}
                />
              </div>
              <Field
                label="Hourly rate (Rs)"
                type="number"
                name="hourlyRate"
                placeholder="2000"
                required
                min={MIN_RATE}
                max={MAX_RATE}
                step="1"
                hint={form.hourlyRate === null ? 'Whole rupees' : `${rupees(form.hourlyRate)} an hour`}
                error={errors.hourlyRate}
                value={form.hourlyRate ?? ''}
                // The server accepts only a number, and the field gives text.
                onChange={({ target }) => change('hourlyRate', target.value === '' ? null : Number(target.value))}
              />
              <Select
                label="Availability"
                options={toOptions(AVAILABILITY)}
                placeholder="Choose your availability"
                required
                {...field('availability')}
              />
              <Field label="City" placeholder="Lahore" required minLength={2} maxLength={80} {...field('city')} />
              <Select
                label="Languages"
                options={toOptions(LANGUAGES)}
                placeholder="Choose your languages"
                required
                {...field('language')}
              />
            </form>
          </Card>
        )}
      </ProfilePage>

      {previewing && (
        <Modal title="How clients see you" onClose={() => setPreviewing(false)}>
          <FreelancerCard profile={form} />
        </Modal>
      )}
    </>
  );
}
