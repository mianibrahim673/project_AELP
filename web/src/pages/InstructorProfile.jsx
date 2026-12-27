import { useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import Button from '../components/Button.jsx';
import Card from '../components/Card.jsx';
import Field from '../components/Field.jsx';
import InstructorCard from '../components/InstructorCard.jsx';
import Modal from '../components/Modal.jsx';
import Select from '../components/Select.jsx';
import Tabs from '../components/Tabs.jsx';
import TextArea from '../components/TextArea.jsx';
import { LANGUAGES } from '../config/languages.js';
import ProfilePage, { PROFILE_FORM_ID } from '../layouts/ProfilePage.jsx';
import { useProfile } from '../lib/useProfile.js';
import InstructorBackground from './InstructorBackground.jsx';
import InstructorHours from './InstructorHours.jsx';

const PAGE = '/instructor/settings';
const TABS = [
  { to: PAGE, label: 'About' },
  { to: `${PAGE}/qualifications`, label: 'Qualifications and skills' },
  { to: `${PAGE}/hours`, label: 'Weekly hours' },
];
const ABOUT_FIELDS = ['fullName', 'headline', 'bio', 'language', 'website'];
const BACKGROUND_FIELDS = ['qualifications', 'experience', 'skills'];
const HOURS_FIELDS = ['hours'];
const MAX_BIO = 1000;
const LANGUAGE_OPTIONS = LANGUAGES.map((language) => ({ value: language, label: language }));

function AboutForm({ profile }) {
  const { form, saved, field, save } = profile;
  return (
    <>
      {saved.verified && (
        <div className="notice-green">
          <strong>Your profile is verified</strong>
          <p>Changes to your name need a new review.</p>
        </div>
      )}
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
            label="Headline"
            placeholder="Frontend instructor"
            required
            minLength={3}
            maxLength={80}
            {...field('headline')}
          />
          <div className="form-wide">
            <TextArea
              label="Bio"
              rows={6}
              required
              minLength={20}
              maxLength={MAX_BIO}
              hint={`20 to ${MAX_BIO} characters. ${form.bio.length} used.`}
              {...field('bio')}
            />
          </div>
          <Select
            label="Language"
            options={LANGUAGE_OPTIONS}
            placeholder="Choose a language"
            required
            {...field('language')}
          />
          <Field
            label="Website"
            type="url"
            placeholder="https://"
            hint="Optional"
            maxLength={200}
            {...field('website')}
          />
        </form>
      </Card>
    </>
  );
}

// All tabs of the instructor's settings. Their data lives here, so changes that are not saved
// yet stay when the user looks at another tab.
export default function InstructorProfile() {
  const { tab } = useParams();
  const about = useProfile('instructor', ABOUT_FIELDS);
  const background = useProfile('instructor', BACKGROUND_FIELDS, 'instructor/background');
  const hours = useProfile('instructor', HOURS_FIELDS, 'instructor/hours');
  const [previewing, setPreviewing] = useState(false);

  if (tab && !['qualifications', 'hours'].includes(tab)) return <Navigate to={PAGE} replace />;

  const shared = {
    tabs: <Tabs label="Instructor profile" items={TABS} />,
    actions: (
      <Button
        variant="secondary"
        disabled={!about.form || !background.form || !hours.form}
        onClick={() => setPreviewing(true)}
      >
        Preview
      </Button>
    ),
  };

  return (
    <>
      {tab === 'hours' && (
        <ProfilePage
          title="Weekly hours"
          text="Show students when you usually teach and answer questions."
          profile={hours}
          {...shared}
        >
          {() => <InstructorHours profile={hours} />}
        </ProfilePage>
      )}
      {tab === 'qualifications' && (
        <ProfilePage
          title="Qualifications and skills"
          text="Add proof so students can trust your background."
          profile={background}
          {...shared}
        >
          {() => <InstructorBackground profile={background} />}
        </ProfilePage>
      )}
      {!tab && (
        <ProfilePage
          title="Instructor profile"
          text="Students see this on every course page."
          profile={about}
          summary={({ headline }) => <p className="muted">{headline || 'Instructor'}</p>}
          {...shared}
        >
          {() => <AboutForm profile={about} />}
        </ProfilePage>
      )}

      {previewing && (
        <Modal title="How students see you" onClose={() => setPreviewing(false)}>
          <InstructorCard
            preview
            profile={{
              ...about.form,
              qualifications: background.form.qualifications,
              experience: background.form.experience,
              skills: background.form.skills,
              hours: hours.form.hours,
            }}
          />
        </Modal>
      )}
    </>
  );
}
