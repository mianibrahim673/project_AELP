import Badge from '../components/Badge.jsx';
import Card from '../components/Card.jsx';
import Field from '../components/Field.jsx';
import ItemsCard from '../components/ItemsCard.jsx';
import ProofUpload from '../components/ProofUpload.jsx';
import TagEditor from '../components/TagEditor.jsx';
import { PROFILE_FORM_ID } from '../layouts/ProfilePage.jsx';
import { yearsText } from '../lib/format.js';

const FIRST_YEAR = 1950;
const THIS_YEAR = new Date().getFullYear();

// A number field gives text. The server accepts only numbers.
const cleanQualification = ({ title, institution, year, ...rest }) => ({
  ...rest,
  title: title.trim(),
  institution: institution.trim(),
  year: Number(year),
});
const cleanExperience = ({ role, startYear, endYear }) => ({
  role: role.trim(),
  startYear: Number(startYear),
  endYear: endYear === null ? null : Number(endYear),
});

function YearField({ min = FIRST_YEAR, ...props }) {
  return <Field type="number" min={min} max={THIS_YEAR} step="1" required {...props} />;
}

// The tab "Qualifications and skills" of the instructor's profile page.
// profile: the result of useProfile for the background.
export default function InstructorBackground({ profile }) {
  const { form, saved, errors, change, changeSaved, save } = profile;

  const setProof = (id, proof) =>
    changeSaved((current) => ({
      ...current,
      qualifications: current.qualifications.map((item) => (item.id === id ? { ...item, proof } : item)),
    }));

  return (
    <div className="background-layout">
      {/* The fields are in small windows with their own forms. This one belongs to "Save changes". */}
      <form id={PROFILE_FORM_ID} onSubmit={save} hidden />

      <div className="stack">
        <ItemsCard
          title="Qualifications"
          noun="qualification"
          items={form.qualifications}
          onChange={(items) => change('qualifications', items)}
          error={errors.qualifications}
          newItem={{ title: '', institution: '', year: '', proof: null }}
          clean={cleanQualification}
          renderItem={({ title, institution, year, proof }) => ({
            title,
            text: `${institution}, ${year}`,
            // Nobody checks proofs yet, so this never says "verified".
            badge: proof ? <Badge tone="blue">Proof added</Badge> : <Badge>Not verified</Badge>,
          })}
          removeNote={({ proof }) => proof && 'If you remove it, its proof is deleted when you save.'}
          renderFields={(item, set) => (
            <>
              <Field
                label="Title"
                placeholder="BS Computer Science"
                required
                minLength={2}
                maxLength={100}
                value={item.title}
                onChange={(event) => set({ title: event.target.value })}
              />
              <Field
                label="Institution"
                placeholder="University of the Punjab"
                required
                minLength={2}
                maxLength={100}
                value={item.institution}
                onChange={(event) => set({ institution: event.target.value })}
              />
              <YearField label="Year" value={item.year} onChange={(event) => set({ year: event.target.value })} />
            </>
          )}
        />

        <ItemsCard
          title="Experience"
          noun="experience"
          items={form.experience}
          onChange={(items) => change('experience', items)}
          error={errors.experience}
          newItem={{ role: '', startYear: '', endYear: null }}
          clean={cleanExperience}
          renderItem={(item) => ({ title: item.role, text: yearsText(item) })}
          renderFields={(item, set) => (
            <>
              <Field
                label="Role"
                placeholder="Frontend developer, Systems Limited"
                required
                minLength={2}
                maxLength={100}
                value={item.role}
                onChange={(event) => set({ role: event.target.value })}
              />
              <YearField
                label="From year"
                value={item.startYear}
                onChange={(event) => set({ startYear: event.target.value })}
              />
              <label className="checkbox">
                <input
                  type="checkbox"
                  checked={item.endYear === null}
                  onChange={(event) => set({ endYear: event.target.checked ? null : '' })}
                />
                I still do this
              </label>
              {item.endYear !== null && (
                <YearField
                  label="To year"
                  min={item.startYear || FIRST_YEAR}
                  value={item.endYear}
                  onChange={(event) => set({ endYear: event.target.value })}
                />
              )}
            </>
          )}
        />
        <p className="muted small">Press “Save changes” at the top to keep your changes.</p>
      </div>

      <div className="stack">
        <Card title="Skills you teach">
          <TagEditor
            label="Add a skill"
            buttonText="Add skill"
            placeholder="For example React"
            tags={form.skills}
            onChange={(tags) => change('skills', tags)}
            error={errors.skills}
          />
        </Card>
        <ProofUpload qualifications={saved.qualifications} onChange={setProof} />
      </div>
    </div>
  );
}
