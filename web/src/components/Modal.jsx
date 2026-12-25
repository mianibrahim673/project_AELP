import { useEffect, useId, useRef } from 'react';
import Button from './Button.jsx';

// The browser's own dialog: it keeps the focus inside and closes with Escape.
export default function Modal({ title, onClose, children }) {
  const dialog = useRef(null);
  const titleId = useId();

  useEffect(() => {
    if (!dialog.current.open) dialog.current.showModal();
  }, []);

  return (
    <dialog ref={dialog} className="modal" aria-labelledby={titleId} onClose={onClose}>
      <div className="page-header">
        <h2 id={titleId}>{title}</h2>
        <Button variant="secondary" onClick={() => dialog.current.close()}>
          Close
        </Button>
      </div>
      {children}
    </dialog>
  );
}
