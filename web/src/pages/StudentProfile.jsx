import { useId, useState } from 'react';
import Button from '../components/Button.jsx';
import Card from '../components/Card.jsx';
import Field from '../components/Field.jsx';
import TagEditor from '../components/TagEditor.jsx';
import TagList from '../components/TagList.jsx';
import TextArea from '../components/TextArea.jsx';
import ProfilePage, { PROFILE_FORM_ID } from '../layouts/ProfilePage.jsx';
import { useProfile } from '../lib/useProfile.js';

const FIELDS = ['fullName', 'city', 'education', 'about', 'teaches', 'learns'];
const MAX_ABOUT = 1000;

// The parts that count for "Profile ...% complete".
const PARTS = ['fullName', 'photoUrl', 'city', 'education', 'about', 'teaches', 'learns'];

function Progress({ saved }) {
  const id = useId();
  // Works for texts, lists and a photo that is still null.
  const filled = PARTS.filter((name) => saved[name]?.length > 0).length;
  const percent = Math.round((filled / PARTS.length) * 100);
  return (
    <div className="profile-progress">
      <progress value={percent} max="100" aria-labelledby={id} />
      <p id={id} className="muted small">
        Profile {percent}% complete
      </p>
    </div>
  );
}

function Skills({ title, tags, tone }) {
  return (
    <div>
      <h3>{title}</h3>
      {tags.length > 0 ? <TagList tags={tags} tone={tone} /> : <p className="muted">Nothing added yet</p>}
    </div>
  );
}

export default function StudentProfile() {
  const profile = useProfile('student', FIELDS);
  const { form, errors, field, change, save } = profile;
  const [editingSkills, setEditingSkills] = useState(false);

  return (
    <ProfilePage
      title="My profile"
      text="Instructors and exchange partners see this page."
      profile={profile}
      summary={({ city }) => <p className="muted">{city ? `Student in ${city}` : 'Student'}</p>}
      footer={(saved) => <Progress saved={saved} />}
    >
      {() => (
        <>
          <Card title="Personal details">
            <form id={PROFILE_FORM_ID} onSubmit={save} className="form-grid">
              <Field
                label="Full name"
                autoComplete="name"
                required
                minLength={2}
                maxLength={80}
                {...field('fullName')}
              />
              <Field label="Email" type="email" value={form.email} readOnly hint="You cannot change this here." />
              <Field label="City" placeholder="Lahore" minLength={2} maxLength={80} {...field('city')} />
              <Field
                label="Education"
                placeholder="BS Computer Science"
                minLength={2}
                maxLength={80}
                {...field('education')}
              />
              <div className="form-wide">
                <TextArea
                  label="About me"
                  rows={5}
                  minLength={20}
                  maxLength={MAX_ABOUT}
                  hint={`20 to ${MAX_ABOUT} characters. ${form.about.length} used.`}
                  {...field('about')}
                />
              </div>
            </form>
          </Card>

          <Card>
            <div className="page-header">
              <h2>Skills and interests</h2>
              <Button variant="secondary" onClick={() => setEditingSkills(!editingSkills)}>
                {editingSkills ? 'Done' : 'Edit skills'}
              </Button>
            </div>
            {editingSkills ? (
              <div className="stack">
                <TagEditor
                  label="I can teach"
                  placeholder="For example Graphic design"
                  tone="green"
                  tags={form.teaches}
                  onChange={(tags) => change('teaches', tags)}
                  error={errors.teaches}
                />
                <TagEditor
                  label="I want to learn"
                  placeholder="For example React"
                  tags={form.learns}
                  onChange={(tags) => change('learns', tags)}
                  suggestion={form.mainInterest}
                  error={errors.learns}
                />
                <p className="muted small">Press “Save changes” at the top to keep your skills.</p>
              </div>
            ) : (
              <div className="stack">
                <Skills title="I can teach" tags={form.teaches} tone="green" />
                <Skills title="I want to learn" tags={form.learns} tone="blue" />
              </div>
            )}
          </Card>
        </>
      )}
    </ProfilePage>
  );
}
