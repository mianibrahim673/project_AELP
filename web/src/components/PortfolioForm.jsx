import { useEffect, useRef, useState } from 'react';
import { api, errorMessage } from '../lib/api.js';
import { useUpload } from '../lib/useUpload.js';
import Button from './Button.jsx';
import Field from './Field.jsx';
import Modal from './Modal.jsx';
import StoredImage from './StoredImage.jsx';
import TagEditor from './TagEditor.jsx';
import TextArea from './TextArea.jsx';
import UploadMessage from './UploadMessage.jsx';

const PATH = '/profile/freelancer/portfolio';
const TYPES = ['image/jpeg', 'image/png'];
const MAX_DESCRIPTION = 500;
const EMPTY = { title: '', description: '', link: '', skills: [], coverUrl: null };

// The window for one project of the portfolio. "Save project" and "Delete" work at once.
// item: a saved project, or null for a new one.
// onSaved gets the saved project, and onDeleted its id. onClose closes the window.
export default function PortfolioForm({ item, onSaved, onDeleted, onClose }) {
  // Filled as soon as a new project is saved. If only the picture fails after that, the next try
  // changes this project and does not add a second one.
  const [saved, setSaved] = useState(item);
  const [form, setForm] = useState(item ?? EMPTY);
  const [file, setFile] = useState(null);
  const [fileAddress, setFileAddress] = useState(null);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const input = useRef(null);
  const cover = useUpload({ types: TYPES, megabytes: 2, wrongType: 'Choose a JPG or PNG picture' });

  // Shows the chosen picture before it is sent.
  useEffect(() => {
    if (!file) return undefined;
    const address = URL.createObjectURL(file);
    setFileAddress(address);
    return () => {
      URL.revokeObjectURL(address);
      setFileAddress(null);
    };
  }, [file]);

  const set = (changes) => setForm((current) => ({ ...current, ...changes }));
  const field = (name) => ({
    value: form[name],
    error: errors[name],
    onChange: (event) => set({ [name]: event.target.value }),
  });
  // A saved picture starts with "/", and a chosen one with "blob:".
  const picture = fileAddress ?? form.coverUrl;

  function keep(changed) {
    setSaved(changed);
    onSaved(changed);
  }

  async function save(event) {
    event.preventDefault();
    setErrors({});
    setMessage('');
    setBusy(true);
    try {
      const { title, description, link, skills } = form;
      const { item: result } = await api(saved ? `${PATH}/${saved.id}` : PATH, {
        method: saved ? 'PUT' : 'POST',
        body: { title, description, link, skills },
      });
      keep(result);

      const path = `${PATH}/${result.id}/cover`;
      if (file) {
        const answer = await cover.upload(path, file, 'Picture saved');
        if (!answer) return setMessage('The project is saved, but its picture is not. You can try again.');
        keep({ ...result, ...answer });
      } else if (result.coverUrl && !form.coverUrl) {
        keep({ ...result, ...(await api(path, { method: 'DELETE' })) });
      }
      onClose();
    } catch (error) {
      setErrors(error.fields ?? {});
      setMessage(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setMessage('');
    setBusy(true);
    try {
      await api(`${PATH}/${saved.id}`, { method: 'DELETE' });
      onDeleted(saved.id);
      onClose();
    } catch (error) {
      setMessage(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title={saved ? 'Edit project' : 'Add project'} onClose={onClose}>
      <form onSubmit={save}>
        <Field
          label="Project title"
          placeholder="Grocery store"
          required
          minLength={2}
          maxLength={80}
          {...field('title')}
        />
        <TextArea
          label="Short description"
          rows={3}
          required
          minLength={10}
          maxLength={MAX_DESCRIPTION}
          hint={`10 to ${MAX_DESCRIPTION} characters. ${form.description.length} used.`}
          {...field('description')}
        />
        <Field label="Link" type="url" placeholder="https://" hint="Optional" maxLength={200} {...field('link')} />
        <TagEditor
          label="Skills used"
          placeholder="For example React"
          tags={form.skills}
          onChange={(skills) => set({ skills })}
          error={errors.skills}
        />

        <div className="cover-field">
          <StoredImage
            className="cover"
            url={picture}
            alt="Cover"
            fallback={<div className="cover" aria-hidden="true" />}
          />
          <div>
            <div className="header-actions">
              <Button variant="secondary" disabled={busy} onClick={() => input.current.click()}>
                {picture ? 'Change cover' : 'Add cover'}
              </Button>
              {picture && (
                <Button
                  variant="text"
                  disabled={busy}
                  onClick={() => {
                    setFile(null);
                    set({ coverUrl: null });
                    cover.clear();
                  }}
                >
                  Remove cover
                </Button>
              )}
            </div>
            <UploadMessage state={cover} hint="Optional. JPG or PNG, up to 2 MB" />
          </div>
          <input
            ref={input}
            type="file"
            accept={TYPES.join(',')}
            hidden
            onChange={(event) => {
              const chosen = event.target.files[0];
              event.target.value = '';
              if (chosen && cover.check(chosen)) setFile(chosen);
            }}
          />
        </div>

        {message && (
          <p className="form-error" role="alert">
            {message}
          </p>
        )}
        {deleting ? (
          <div role="group" aria-label="Delete this project?">
            <p>Delete this project and its picture? You cannot undo this.</p>
            <div className="header-actions">
              <Button variant="danger" disabled={busy} onClick={remove}>
                Yes, delete
              </Button>
              <Button variant="secondary" disabled={busy} onClick={() => setDeleting(false)}>
                Keep it
              </Button>
            </div>
          </div>
        ) : (
          <div className="header-actions">
            <Button type="submit" disabled={busy}>
              {busy ? 'Saving...' : 'Save project'}
            </Button>
            {saved && (
              <Button variant="secondary" disabled={busy} onClick={() => setDeleting(true)}>
                Delete
              </Button>
            )}
          </div>
        )}
      </form>
    </Modal>
  );
}
