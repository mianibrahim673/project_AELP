import { useState } from 'react';
import { api, errorMessage } from './api.js';

// Sends one file at a time and keeps the messages for it.
// types: allowed content types. megabytes: the largest size. wrongType: the message for other files.
export function useUpload({ types, megabytes, wrongType }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  function clear() {
    setError('');
    setNotice('');
  }

  // Runs a request and shows how it went. Returns the answer, or null when it failed.
  async function run(path, options, done) {
    clear();
    setBusy(true);
    try {
      const result = await api(path, options);
      setNotice(done);
      return result;
    } catch (problem) {
      setError(errorMessage(problem));
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function upload(path, file, done) {
    clear();
    // Only saves a wasted upload. The server checks the real content.
    const problem = !types.includes(file.type)
      ? wrongType
      : file.size > megabytes * 1024 * 1024 && `Choose a file up to ${megabytes} MB`;
    if (problem) {
      setError(problem);
      return null;
    }
    return run(path, { method: 'PUT', body: file }, done);
  }

  return { busy, error, notice, clear, run, upload };
}
