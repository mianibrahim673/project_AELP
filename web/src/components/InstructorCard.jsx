import Avatar from './Avatar.jsx';
import Badge from './Badge.jsx';

// How students see an instructor. The course page can use it too.
export default function InstructorCard({ profile }) {
  const { fullName, photoUrl, headline, bio, language, website, verified } = profile;
  // While someone is still typing, the address may not be a safe link yet.
  const isLink = /^https?:\/\//i.test(website);

  return (
    <article className="instructor-card">
      <Avatar name={fullName} photoUrl={photoUrl} />
      <div>
        <h3>{fullName || 'Your name'}</h3>
        <p className="muted">{headline || 'Your headline'}</p>
        {verified && <Badge tone="green">Verified</Badge>}
        <p className="bio">{bio || 'Your bio'}</p>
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
      </div>
    </article>
  );
}
