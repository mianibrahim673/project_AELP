import StoredImage from './StoredImage.jsx';

// Two letters at most: the first letters of the first and the last name.
function initials(name) {
  const words = name.trim().split(/\s+/);
  const letters = words.length > 1 ? [words[0], words.at(-1)] : words;
  return letters.map((word) => [...word][0] ?? '').join('').toUpperCase();
}

// The name is always written next to the avatar, so screen readers can skip the picture.
export default function Avatar({ name, photoUrl }) {
  const letters = (
    <span className="avatar" aria-hidden="true">
      {initials(name)}
    </span>
  );
  return <StoredImage className="avatar" url={photoUrl} alt="" fallback={letters} />;
}
