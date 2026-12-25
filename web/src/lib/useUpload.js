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

  // Shows what is wrong with a file and returns whether it may be sent.
  // Only saves a wasted upload. The server checks the real content.
  function check(file) {
    clear();
    if (!types.includes(file.type)) setError(wrongType);
    else if (file.size > megabytes * 1024 * 1024) setError(`Choose a file up to ${megabytes} MB`);
    else return true;
    return false;
  }

  async function upload(path, file, done) {
    return check(file) ? run(path, { method: 'PUT', body: file }, done) : null;
  }

  return { busy, error, notice, clear, check, run, upload };
}
