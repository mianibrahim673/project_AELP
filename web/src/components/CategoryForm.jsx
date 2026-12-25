import { useEffect, useRef, useState } from 'react';
import { api, errorMessage } from '../lib/api.js';
import Button from './Button.jsx';
import Card from './Card.jsx';
import Field from './Field.jsx';
import Select from './Select.jsx';
import Switch from './Switch.jsx';
import TextArea from './TextArea.jsx';

const PATH = '/admin/categories';
const EMPTY = { name: '', parent: '', description: '', visible: true };

// Adds a category, or changes or deletes the given one. Give it a new key to start again.
// category: the one to edit, or null. categories: all of them, for the list of parents.
// onDone gets the text to show after saving or deleting.
export default function CategoryForm({ category, categories, onDone, onCancel }) {
  const [form, setForm] = useState(category ? { ...category, parent: category.parent ?? '' } : EMPTY);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const element = useRef(null);

  // On a phone the form is far below the button "Edit".
  useEffect(() => {
    if (category) element.current.querySelector('input').focus();
  }, [category]);

  const set = (changes) => setForm((current) => ({ ...current, ...changes }));
  const field = (name) => ({
    value: form[name],
    error: errors[name],
    onChange: (event) => set({ [name]: event.target.value }),
  });

  const hasChildren = Boolean(category) && categories.some(({ parent }) => parent === category.id);
  const parents = categories.filter(({ id, parent }) => !parent && id !== category?.id);
  const keepReason =
    (hasChildren && 'It has subcategories. Delete or move them first.') ||
    (category?.courses > 0 && 'It has courses, so it cannot be deleted. You can hide it.');

  async function send(path, options, done) {
    setErrors({});
    setMessage('');
    setBusy(true);
    try {
      await api(path, options);
      onDone(done);
    } catch (error) {
      setErrors(error.fields ?? {});
      setMessage(errorMessage(error));
      setBusy(false);
    }
  }

  function save(event) {
    event.preventDefault();
    const { name, parent, description, visible } = form;
    const body = { name, parent, description, visible };
    if (category) send(`${PATH}/${category.id}`, { method: 'PUT', body }, `${name.trim()} is saved`);
    else send(PATH, { method: 'POST', body }, `${name.trim()} is added`);
  }

  const remove = () => send(`${PATH}/${category.id}`, { method: 'DELETE' }, `${category.name} is deleted`);

  return (
    <Card title={category ? 'Edit category' : 'Add category'}>
      <form ref={element} onSubmit={save}>
        <Field label="Name" placeholder="Development" required minLength={2} maxLength={60} {...field('name')} />
        <Select
          label="Parent category"
          placeholder="None"
          options={parents.map(({ id, name }) => ({ value: id, label: name }))}
          disabled={hasChildren}
          hint={hasChildren ? 'It has subcategories, so it stays at the top.' : undefined}
          {...field('parent')}
        />
        <TextArea label="Description" rows={3} maxLength={300} hint="Optional" {...field('description')} />
        <Switch label="Show to students" checked={form.visible} onChange={(visible) => set({ visible })} />

        {message && (
          <p className="form-error" role="alert">
            {message}
          </p>
        )}
        <Button type="submit" className="button-block" disabled={busy}>
          {busy ? 'Please wait...' : 'Save category'}
        </Button>
      </form>

      {category &&
        (deleting ? (
          <div className="card-button" role="group" aria-label="Delete this category?">
            <p>Delete {category.name}? You cannot undo this.</p>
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
          <div className="card-button">
            <div className="header-actions">
              <Button variant="secondary" disabled={busy} onClick={onCancel}>
                Cancel
              </Button>
              <Button variant="text" disabled={busy || Boolean(keepReason)} onClick={() => setDeleting(true)}>
                Delete
              </Button>
            </div>
            {keepReason && <p className="field-hint">{keepReason}</p>}
          </div>
        ))}
    </Card>
  );
}
