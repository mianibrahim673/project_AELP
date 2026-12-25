import { useRef, useState } from 'react';
import { api, errorMessage } from '../lib/api.js';
import Avatar from './Avatar.jsx';
import Button from './Button.jsx';

const TYPES = ['image/jpeg', 'image/png'];
const MAX_BYTES = 2 * 1024 * 1024;

// Shows the photo and saves a new one at once. For the profile page of any role.
// children appear between the photo and the button.
export default function PhotoPicker({ name, photoUrl, onChange, children }) {
  const input = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function handleFile(event) {
    const file = event.target.files[0];
    // Emptied, so choosing the same file again also counts as a change.
    event.target.value = '';
    if (!file) return;

    setNotice('');
    setError('');
    // Only saves a wasted upload. The server checks the real content.
    if (!TYPES.includes(file.type)) return setError('Choose a JPG or PNG photo');
    if (file.size > MAX_BYTES) return setError('Choose a photo up to 2 MB');

    setBusy(true);
    try {
      const result = await api('/profile/photo', { method: 'PUT', body: file });
      onChange(result.photoUrl);
      setNotice('Photo saved');
    } catch (problem) {
      setError(errorMessage(problem));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Avatar name={name} photoUrl={photoUrl} />
      {children}
      <input ref={input} type="file" accept={TYPES.join(',')} onChange={handleFile} hidden />
      <Button variant="secondary" onClick={() => input.current.click()} disabled={busy}>
        {busy ? 'Saving photo...' : 'Change photo'}
      </Button>
      {error ? (
        <p className="form-error small" role="alert">
          {error}
        </p>
      ) : (
        <p className="muted small" role="status">
          {notice || 'JPG or PNG, up to 2 MB'}
        </p>
      )}
    </>
  );
}
