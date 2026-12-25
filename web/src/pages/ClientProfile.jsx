import Badge from '../components/Badge.jsx';
import Card from '../components/Card.jsx';
import Field from '../components/Field.jsx';
import Select from '../components/Select.jsx';
import TextArea from '../components/TextArea.jsx';
import { INDUSTRIES } from '../config/industries.js';
import ProfilePage, { PROFILE_FORM_ID } from '../layouts/ProfilePage.jsx';
import { useProfile } from '../lib/useProfile.js';

const FIELDS = ['fullName', 'companyName', 'industry', 'location', 'about'];
const MAX_ABOUT = 1000;
const INDUSTRY_OPTIONS = INDUSTRIES.map((industry) => ({ value: industry, label: industry }));

export default function ClientProfile() {
  const profile = useProfile('client', FIELDS);
  const { form, saved, field, save } = profile;

  return (
    <ProfilePage
      title="Client profile"
      text="Freelancers read this before they send a proposal."
      profile={profile}
      summary={({ companyName, location }) => (
        <>
          <p className="muted">{[companyName, location].filter(Boolean).join(', ') || 'Client'}</p>
          <p className="muted small">No reviews yet</p>
        </>
      )}
    >
      {() => (
        <>
          <Card title="Business details">
            <form id={PROFILE_FORM_ID} onSubmit={save} className="form-grid">
              <Field
                label="Contact name"
                autoComplete="name"
                required
                minLength={2}
                maxLength={80}
                {...field('fullName')}
              />
              <Field
                label="Company name"
                autoComplete="organization"
                hint="Optional. Leave it empty if you hire for yourself."
                minLength={2}
                maxLength={80}
                {...field('companyName')}
              />
              <Select
                label="Industry"
                options={INDUSTRY_OPTIONS}
                placeholder="Choose an industry"
                required
                {...field('industry')}
              />
              <Field
                label="Location"
                placeholder="Lahore"
                required
                minLength={2}
                maxLength={80}
                {...field('location')}
              />
              <div className="form-wide">
                <TextArea
                  label="About"
                  rows={5}
                  required
                  minLength={20}
                  maxLength={MAX_ABOUT}
                  hint={`20 to ${MAX_ABOUT} characters. ${form.about.length} used.`}
                  {...field('about')}
                />
              </div>
            </form>
          </Card>

          <Card title="Verification">
            <ul className="status-list">
              <li>
                <div>
                  <strong>Email</strong>
                  <p className="muted">{saved.email}</p>
                </div>
                {saved.emailVerified ? <Badge tone="green">Verified</Badge> : <Badge>Not verified</Badge>}
              </li>
              <li>
                <div>
                  <strong>Identity document</strong>
                  <p className="muted">CNIC or passport</p>
                </div>
                <Badge>Not available yet</Badge>
              </li>
            </ul>
          </Card>
        </>
      )}
    </ProfilePage>
  );
}
