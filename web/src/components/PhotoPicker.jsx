import { useRef } from 'react';
import { useUpload } from '../lib/useUpload.js';
import Avatar from './Avatar.jsx';
import Button from './Button.jsx';
import UploadMessage from './UploadMessage.jsx';

const TYPES = ['image/jpeg', 'image/png'];

// Shows the photo and saves a new one at once. For the profile page of any role.
// children appear between the photo and the button.
export default function PhotoPicker({ name, photoUrl, onChange, children }) {
  const input = useRef(null);
  const photo = useUpload({ types: TYPES, megabytes: 2, wrongType: 'Choose a JPG or PNG photo' });

  async function handleFile(event) {
    const file = event.target.files[0];
    // Emptied, so choosing the same file again also counts as a change.
    event.target.value = '';
    if (!file) return;

    const result = await photo.upload('/profile/photo', file, 'Photo saved');
    if (result) onChange(result.photoUrl);
  }

  return (
    <>
      <Avatar name={name} photoUrl={photoUrl} />
      {children}
      <input ref={input} type="file" accept={TYPES.join(',')} onChange={handleFile} hidden />
      <Button variant="secondary" onClick={() => input.current.click()} disabled={photo.busy}>
        {photo.busy ? 'Saving photo...' : 'Change photo'}
      </Button>
      <UploadMessage state={photo} hint="JPG or PNG, up to 2 MB" />
    </>
  );
}
