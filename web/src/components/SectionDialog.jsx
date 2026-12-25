import { useState } from 'react';
import { api, errorMessage } from '../lib/api.js';
import Button from './Button.jsx';
import Field from './Field.jsx';
import Modal from './Modal.jsx';

// Adds a section, or renames the given one. onSaved gets the sections and lessons after that.
export default function SectionDialog({ path, section, onClose, onSaved }) {
  const [title, setTitle] = useState(section?.title ?? '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function save(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const options = { method: section ? 'PUT' : 'POST', body: { title } };
      onSaved(await api(section ? `${path}/${section.id}` : path, options));
    } catch (problem) {
      setError(problem.fields?.title ?? errorMessage(problem));
      setBusy(false);
    }
  }

  return (
    <Modal title={section ? 'Rename section' : 'Add a section'} onClose={onClose}>
      <form onSubmit={save}>
        <Field
          label="Section title"
          required
          maxLength={100}
          placeholder="Getting started"
          value={title}
          error={error}
          onChange={(event) => setTitle(event.target.value)}
        />
        <Button type="submit" disabled={busy}>
          {busy ? 'Please wait...' : 'Save section'}
        </Button>
      </form>
    </Modal>
  );
}
