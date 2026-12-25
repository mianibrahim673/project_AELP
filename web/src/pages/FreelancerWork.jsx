import Button from '../components/Button.jsx';
import Card from '../components/Card.jsx';
import ExperienceCard from '../components/ExperienceCard.jsx';
import PortfolioGrid from '../components/PortfolioGrid.jsx';
import TagEditor from '../components/TagEditor.jsx';
import { PROFILE_FORM_ID } from '../layouts/ProfilePage.jsx';

// The tab "Skills and portfolio" of the freelancer's profile page.
// profile: the result of useProfile for this part. onEditProject opens the window of a project.
export default function FreelancerWork({ profile, onEditProject }) {
  const { form, errors, saving, change, save } = profile;

  return (
    <>
      {/* The fields are outside this form, because the experience window has its own form. */}
      <form id={PROFILE_FORM_ID} onSubmit={save} hidden />

      <div className="work-layout">
        <Card title="Skills">
          <TagEditor
            label="Add a skill"
            buttonText="Add skill"
            placeholder="For example React"
            tags={form.skills}
            onChange={(tags) => change('skills', tags)}
            error={errors.skills}
          />
        </Card>
        <ExperienceCard
          items={form.experience}
          onChange={(items) => change('experience', items)}
          error={errors.experience}
        />
      </div>
      <div className="save-row">
        <Button type="submit" form={PROFILE_FORM_ID} disabled={saving}>
          {saving ? 'Saving...' : 'Save skills and experience'}
        </Button>
        <span className="muted small">Projects are saved on their own, in their window.</span>
      </div>

      <h2>Portfolio</h2>
      {form.portfolio.length > 0 ? (
        <PortfolioGrid items={form.portfolio} onEdit={onEditProject} />
      ) : (
        <Card>
          <p className="muted">No projects yet. Press “Add project” to show clients what you have made.</p>
        </Card>
      )}
    </>
  );
}
