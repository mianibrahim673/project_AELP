import { useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import Badge from '../components/Badge.jsx';
import Button from '../components/Button.jsx';
import Card from '../components/Card.jsx';
import Field from '../components/Field.jsx';
import FreelancerCard from '../components/FreelancerCard.jsx';
import Modal from '../components/Modal.jsx';
import PortfolioForm from '../components/PortfolioForm.jsx';
import Select from '../components/Select.jsx';
import Tabs from '../components/Tabs.jsx';
import TextArea from '../components/TextArea.jsx';
import { AVAILABILITY, MAX_PROJECTS, MAX_RATE, MIN_RATE } from '../config/freelancing.js';
import { LANGUAGES } from '../config/languages.js';
import ProfilePage, { PROFILE_FORM_ID } from '../layouts/ProfilePage.jsx';
import { rupees } from '../lib/format.js';
import { useProfile } from '../lib/useProfile.js';
import FreelancerWork from './FreelancerWork.jsx';

const PAGE = '/freelancer/settings';
const TABS = [
  { to: PAGE, label: 'About' },
  { to: `${PAGE}/portfolio`, label: 'Skills and portfolio' },
];
const ABOUT_FIELDS = ['fullName', 'title', 'overview', 'hourlyRate', 'availability', 'city', 'language'];
const WORK_FIELDS = ['skills', 'experience'];
const MAX_OVERVIEW = 1000;
const toOptions = (values) => values.map((value) => ({ value, label: value }));

function AboutForm({ profile }) {
  const { form, errors, field, change, save } = profile;
  return (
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
  );
}

// Both tabs of the freelancer's settings. Their data lives here, so changes that are not saved
// yet stay when the user looks at the other tab.
export default function FreelancerProfile() {
  const { tab } = useParams();
  const about = useProfile('freelancer', ABOUT_FIELDS);
  const work = useProfile('freelancer', WORK_FIELDS, 'freelancer/background');
  const [previewing, setPreviewing] = useState(false);
  // The open project window: { item }, where item is null for a new project.
  const [project, setProject] = useState(null);

  if (tab && tab !== 'portfolio') return <Navigate to={PAGE} replace />;

  const changePortfolio = (update) =>
    work.changeSaved((current) => ({ ...current, portfolio: update(current.portfolio) }));

  // Changes the project in its place, or puts a new one first, as the server does.
  const keepProject = (item) =>
    changePortfolio((items) =>
      items.some(({ id }) => id === item.id)
        ? items.map((other) => (other.id === item.id ? item : other))
        : [item, ...items],
    );

  const tabs = <Tabs label="Freelancer profile" items={TABS} />;
  const preview = (
    <Button variant="secondary" disabled={!about.form || !work.form} onClick={() => setPreviewing(true)}>
      Preview
    </Button>
  );

  return (
    <>
      {tab ? (
        <ProfilePage
          title="Skills and portfolio"
          text="Show clients what you have made."
          profile={work}
          tabs={tabs}
          saveInHeader={false}
          actions={
            <>
              {preview}
              <Button
                disabled={(work.form?.portfolio.length ?? 0) >= MAX_PROJECTS}
                onClick={() => setProject({ item: null })}
              >
                Add project
              </Button>
            </>
          }
        >
          {() => <FreelancerWork profile={work} onEditProject={(item) => setProject({ item })} />}
        </ProfilePage>
      ) : (
        <ProfilePage
          title="Freelancer profile"
          text="Clients see this when they search."
          profile={about}
          tabs={tabs}
          actions={preview}
          summary={({ title }) => (
            <>
              <p className="muted">{title || 'Freelancer'}</p>
              {/* Nobody checks identities yet, so this is the same for everyone. */}
              <Badge>Identity not verified</Badge>
            </>
          )}
        >
          {() => <AboutForm profile={about} />}
        </ProfilePage>
      )}

      {project && (
        <PortfolioForm
          item={project.item}
          onSaved={keepProject}
          onDeleted={(id) => changePortfolio((items) => items.filter((other) => other.id !== id))}
          onClose={() => setProject(null)}
        />
      )}

      {previewing && (
        <Modal title="How clients see you" onClose={() => setPreviewing(false)}>
          <FreelancerCard
            profile={{
              ...about.form,
              skills: work.form.skills,
              experience: work.form.experience,
              portfolio: work.form.portfolio,
            }}
          />
        </Modal>
      )}
    </>
  );
}
