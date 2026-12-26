import { useState } from 'react';
import { fileState, fileUrl } from '../lib/api.js';
import Button from './Button.jsx';

const PROBLEMS = {
  gone: 'This file is not on the server any more.',
  unknown: 'The file could not be opened. Please try again.',
};

// Shows a private PDF in a new tab. It asks first whether the file is there.
export default function OpenPdf({ path, children, ...props }) {
  const [message, setMessage] = useState('');

  async function open() {
    setMessage('');
    // The tab opens at the click itself. A browser blocks a tab that opens later.
    const tab = window.open('', '_blank');
    const url = fileUrl(path);
    const state = await fileState(url);
    if (state !== 'there') {
      tab?.close();
      setMessage(PROBLEMS[state]);
    } else if (tab) {
      tab.opener = null;
      tab.location.replace(url);
    } else {
      setMessage('Your browser blocked the new tab. Allow it, or download the file.');
    }
  }

  return (
    <>
      <Button variant="text" onClick={open} {...props}>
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
