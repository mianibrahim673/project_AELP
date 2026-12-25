import Badge from '../components/Badge.jsx';
import Card from '../components/Card.jsx';
import ExperienceCard from '../components/ExperienceCard.jsx';
import Field from '../components/Field.jsx';
import ItemsCard from '../components/ItemsCard.jsx';
import ProofUpload from '../components/ProofUpload.jsx';
import TagEditor from '../components/TagEditor.jsx';
import YearField from '../components/YearField.jsx';
import { PROFILE_FORM_ID } from '../layouts/ProfilePage.jsx';

// A number field gives text. The server accepts only numbers.
const cleanQualification = ({ title, institution, year, ...rest }) => ({
  ...rest,
  title: title.trim(),
  institution: institution.trim(),
  year: Number(year),
});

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

        <ExperienceCard
          items={form.experience}
          onChange={(items) => change('experience', items)}
          error={errors.experience}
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
