import { useState } from 'react';
import Button from './Button.jsx';
import Card from './Card.jsx';
import Modal from './Modal.jsx';

const MAX_ITEMS = 10;

// A list whose items are added, edited and removed in a small window, for example qualifications.
// It saves nothing itself: onChange gets the new list.
// noun: "qualification". newItem: the empty form. clean: turns the form into an item.
// renderItem(item): { title, text, badge }. renderFields(item, set): the form fields, where
// set({ year: 2020 }) changes the form. removeNote(item): an optional warning.
export default function ItemsCard({
  title,
  noun,
  items,
  onChange,
  newItem,
  clean,
  renderItem,
  renderFields,
  removeNote,
  error,
}) {
  // The open form: { index, item }. The index is items.length for a new item.
  const [open, setOpen] = useState(null);
  const isNew = open?.index === items.length;

  function keep(event) {
    event.preventDefault();
    onChange(items.toSpliced(open.index, 1, clean(open.item)));
    setOpen(null);
  }

  function remove() {
    onChange(items.toSpliced(open.index, 1));
    setOpen(null);
  }

  const note = open && !isNew && removeNote?.(open.item);

  return (
    <Card title={title}>
      {items.length === 0 && <p className="muted">Nothing added yet</p>}
      <ul className="status-list">
        {items.map((item, index) => {
          const row = renderItem(item);
          return (
            <li key={item.id ?? `new-${index}`}>
              <div>
                <strong>{row.title}</strong>
                <p className="muted">{row.text}</p>
              </div>
              <div className="header-actions">
                {row.badge}
                <Button
                  variant="text"
                  aria-label={`Edit ${row.title}`}
                  onClick={() => setOpen({ index, item })}
                >
                  Edit
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
      <Button
        variant="secondary"
        className="card-button"
        disabled={items.length >= MAX_ITEMS}
        onClick={() => setOpen({ index: items.length, item: newItem })}
      >
        Add {noun}
      </Button>

      {open && (
        <Modal title={`${isNew ? 'Add' : 'Edit'} ${noun}`} onClose={() => setOpen(null)}>
          <form onSubmit={keep}>
            {renderFields(open.item, (changes) =>
              setOpen((current) => ({ ...current, item: { ...current.item, ...changes } })),
            )}
            {note && <p className="muted small">{note}</p>}
            <div className="header-actions">
              <Button type="submit">{isNew ? 'Add' : 'Update'}</Button>
              {!isNew && (
                <Button variant="secondary" onClick={remove}>
                  Remove
                </Button>
              )}
            </div>
          </form>
        </Modal>
      )}
    </Card>
  );
}
