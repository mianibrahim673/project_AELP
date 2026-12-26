import { useState } from 'react';
import { fileState, fileUrl } from '../lib/api.js';
import { openTab } from '../lib/openTab.js';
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
    try {
      const opened = await openTab(async () => {
        const state = await fileState(fileUrl(path));
        if (state !== 'there') throw new Error(PROBLEMS[state]);
        return fileUrl(path);
      });
      if (!opened) setMessage('Your browser blocked the new tab. Allow it, or download the file.');
    } catch (error) {
      setMessage(error.message);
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
