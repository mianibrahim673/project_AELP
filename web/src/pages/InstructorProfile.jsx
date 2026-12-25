import { useState } from 'react';
import Button from '../components/Button.jsx';
import Card from '../components/Card.jsx';
import Field from '../components/Field.jsx';
import InstructorCard from '../components/InstructorCard.jsx';
import Modal from '../components/Modal.jsx';
import Select from '../components/Select.jsx';
import TextArea from '../components/TextArea.jsx';
import { LANGUAGES } from '../config/languages.js';
import ProfilePage, { PROFILE_FORM_ID } from '../layouts/ProfilePage.jsx';
import { useProfile } from '../lib/useProfile.js';

const FIELDS = ['fullName', 'headline', 'bio', 'language', 'website'];
const MAX_BIO = 1000;
const LANGUAGE_OPTIONS = LANGUAGES.map((language) => ({ value: language, label: language }));

export default function InstructorProfile() {
  const profile = useProfile('instructor', FIELDS);
  const { form, saved, field, save } = profile;
  const [previewing, setPreviewing] = useState(false);

  return (
    <>
      <ProfilePage
        title="Instructor profile"
        text="Students see this on every course page."
        profile={profile}
        summary={({ headline }) => <p className="muted">{headline || 'Instructor'}</p>}
        actions={
          <Button variant="secondary" onClick={() => setPreviewing(true)}>
            Preview
          </Button>
        }
      >
        {() => (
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
        )}
      </ProfilePage>

      {previewing && (
        <Modal title="How students see you" onClose={() => setPreviewing(false)}>
          <InstructorCard profile={form} />
        </Modal>
      )}
    </>
  );
}
