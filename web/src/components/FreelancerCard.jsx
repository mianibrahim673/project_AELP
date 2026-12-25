import { rupees } from '../lib/format.js';
import Avatar from './Avatar.jsx';
import { ExperienceSection, SkillsSection } from './CardSections.jsx';
import PortfolioGrid from './PortfolioGrid.jsx';

// How clients see a freelancer. The search page can use it too. The email never appears here.
export default function FreelancerCard({ profile }) {
  const { fullName, photoUrl, title, overview, hourlyRate, availability, city, language } = profile;
  const { skills, experience, portfolio } = profile;

  return (
    <article>
      <div className="profile-card">
        <Avatar name={fullName} photoUrl={photoUrl} />
        <div>
          <h3>{fullName || 'Your name'}</h3>
          <p className="muted">{title || 'Your professional title'}</p>
          {hourlyRate !== null && (
            <p>
              <strong>{rupees(hourlyRate)}</strong> an hour
            </p>
          )}
          <p className="bio">{overview || 'Your overview'}</p>
          <p className="muted">{[availability, city, language].filter(Boolean).join(' · ')}</p>
          <SkillsSection skills={skills} />
          <ExperienceSection experience={experience} />
        </div>
      </div>
      {portfolio.length > 0 && (
        <>
          <h3 className="portfolio-title">Portfolio</h3>
          <PortfolioGrid items={portfolio} />
        </>
      )}
    </article>
  );
}
