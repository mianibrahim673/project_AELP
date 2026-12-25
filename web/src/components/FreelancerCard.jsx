import { rupees } from '../lib/format.js';
import Avatar from './Avatar.jsx';

// How clients see a freelancer. The search page can use it too. The email never appears here.
export default function FreelancerCard({ profile }) {
  const { fullName, photoUrl, title, overview, hourlyRate, availability, city, language } = profile;

  return (
    <article className="profile-card">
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
      </div>
    </article>
  );
}
