import { useCallback, useEffect, useState } from 'react';
import Button from '../components/Button.jsx';
import Card from '../components/Card.jsx';
import Field from '../components/Field.jsx';
import InstructorCard from '../components/InstructorCard.jsx';
import Modal from '../components/Modal.jsx';
import PhotoPicker from '../components/PhotoPicker.jsx';
import Select from '../components/Select.jsx';
import TextArea from '../components/TextArea.jsx';
import { LANGUAGES } from '../config/languages.js';
import { useAuth } from '../context/AuthContext.jsx';
import { api, errorMessage } from '../lib/api.js';

const FORM_ID = 'instructor-profile';
const MAX_BIO = 1000;
const LANGUAGE_OPTIONS = LANGUAGES.map((language) => ({ value: language, label: language }));

export default function InstructorProfile() {
  const { updateUser } = useAuth();
  // What the form shows now, saved or not. null until it is loaded.
  const [profile, setProfile] = useState(null);
  const [saved, setSaved] = useState(null);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);
  const [previewing, setPreviewing] = useState(false);

  const load = useCallback(async () => {
    setMessage('');
    try {
      const result = await api('/profile/instructor');
      setProfile(result.profile);
      setSaved(result.profile);
    } catch (error) {
      setMessage(errorMessage(error));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const field = (name) => ({
    name,
    value: profile[name],
    error: errors[name],
    onChange: (event) => {
      setProfile({ ...profile, [name]: event.target.value });
      setNotice('');
    },
  });

  function handlePhoto(photoUrl) {
    // The form may have changed during the upload, so only the photo is replaced.
    setProfile((current) => ({ ...current, photoUrl }));
    setSaved((current) => ({ ...current, photoUrl }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const { fullName, headline, bio, language, website } = profile;

    setErrors({});
    setMessage('');
    setNotice('');
    setSaving(true);
    try {
      const result = await api('/profile/instructor', {
        method: 'PUT',
        body: { fullName, headline, bio, language, website },
      });
      setProfile(result.profile);
      setSaved(result.profile);
      updateUser({ fullName: result.profile.fullName });
      setNotice('Your profile is saved');
    } catch (error) {
      setErrors(error.fields ?? {});
      setMessage(errorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  if (!profile) {
    return (
      <>
        <h1>Instructor profile</h1>
        {message ? (
          <>
            <p className="form-error" role="alert">
              {message}
            </p>
            <Button onClick={load}>Try again</Button>
          </>
        ) : (
          <p className="muted" role="status">
            Loading...
          </p>
        )}
      </>
    );
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Instructor profile</h1>
          <p className="muted">Students see this on every course page.</p>
        </div>
        <div className="header-actions">
          <Button variant="secondary" onClick={() => setPreviewing(true)}>
            Preview
          </Button>
          <Button type="submit" form={FORM_ID} disabled={saving}>
            {saving ? 'Saving...' : 'Save changes'}
          </Button>
        </div>
      </div>

      {message && (
        <p className="form-error" role="alert">
          {message}
        </p>
      )}
      <p className="form-success" role="status">
        {notice}
      </p>

      <div className="profile-layout">
        <Card className="profile-summary">
          <PhotoPicker name={saved.fullName} photoUrl={saved.photoUrl} onChange={handlePhoto}>
            <h2>{saved.fullName}</h2>
            <p className="muted">{saved.headline || 'Instructor'}</p>
          </PhotoPicker>
        </Card>

        <div>
          {saved.verified && (
            <div className="notice-green">
              <strong>Your profile is verified</strong>
              <p>Changes to your name need a new review.</p>
            </div>
          )}
          <Card title="About you">
            <form id={FORM_ID} onSubmit={handleSubmit} className="form-grid">
              <Field label="Full name" autoComplete="name" required minLength={2} maxLength={80} {...field('fullName')} />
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
                  hint={`20 to ${MAX_BIO} characters. ${profile.bio.length} used.`}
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
        </div>
      </div>

      {previewing && (
        <Modal title="How students see you" onClose={() => setPreviewing(false)}>
          <InstructorCard profile={profile} />
        </Modal>
      )}
    </>
  );
}
