import Avatar from './Avatar.jsx';
import Badge from './Badge.jsx';
import { ExperienceSection, SkillsSection } from './CardSections.jsx';
import HoursSection from './HoursSection.jsx';

// How students see an instructor. Proof files are private, so nothing about them appears here.
// preview: the instructor sees it while typing, so an empty part shows what belongs there.
export default function InstructorCard({ profile, preview = false }) {
  const { fullName, photoUrl, headline, bio, language, website, verified } = profile;
  const { qualifications, experience, skills, hours } = profile;
  // While someone is still typing, the address may not be a safe link yet.
  const isLink = /^https?:\/\//i.test(website);

  return (
    <article className="profile-card">
      <Avatar name={fullName} photoUrl={photoUrl} />
      <div>
        <h3>{fullName || 'Your name'}</h3>
        {(headline || preview) && <p className="muted">{headline || 'Your headline'}</p>}
        {verified && <Badge tone="green">Verified</Badge>}
        {(bio || preview) && <p className="bio">{bio || 'Your bio'}</p>}
        {language && <p>Teaches in {language}</p>}
        {website && (
          <p>
            {isLink ? (
              <a href={website} target="_blank" rel="noopener noreferrer nofollow">
                {website}
              </a>
            ) : (
              website
            )}
          </p>
        )}
        <HoursSection hours={hours} />
        <SkillsSection skills={skills} />
        {qualifications.length > 0 && (
          <>
            <h4>Qualifications</h4>
            <ul>
              {qualifications.map(({ title, institution, year }) => (
                <li key={`${title}|${institution}|${year}`}>
                  {title}, {institution}, {year}
                </li>
              ))}
            </ul>
          </>
        )}
        <ExperienceSection experience={experience} />
      </div>
    </article>
  );
}
