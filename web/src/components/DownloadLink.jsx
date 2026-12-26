import { useState } from 'react';
import { fileState, fileUrl } from '../lib/api.js';
import Button from './Button.jsx';

const PROBLEMS = {
  gone: 'This file is not on the server any more.',
  unknown: 'The file could not be downloaded. Please try again.',
};

// Downloads a private file. It asks first whether the file is there, because a link to a missing
// file would replace the page with an error. canUpload: whether this user can upload it again.
export default function DownloadLink({ path, canUpload = false, variant = 'text', children, ...props }) {
  const [message, setMessage] = useState('');

  async function download() {
    setMessage('');
    const url = fileUrl(path);
    const state = await fileState(url);
    if (state === 'there') window.location.assign(url);
    else setMessage(canUpload && state === 'gone' ? `${PROBLEMS.gone} Please upload it again.` : PROBLEMS[state]);
  }

  return (
    <>
      <Button variant={variant} onClick={download} {...props}>
        {children}
      </Button>
      {message && (
        <span className="form-error small" role="alert">
          {message}
        </span>
      )}
    </>
  );
}
