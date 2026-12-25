import { useEffect, useRef } from 'react';
import { useBlocker, useNavigate } from 'react-router-dom';
import Button from '../components/Button.jsx';
import Modal from '../components/Modal.jsx';

// Asks before the user leaves a page with something that is not saved.
// Returns { dialog, leave }. Show dialog somewhere in the page. leave(address) goes to another
// page without asking, for example right after saving.
export function useLeaveWarning(unsaved) {
  const navigate = useNavigate();
  const allowed = useRef(false);

  // Links inside the website and the buttons "back" and "forward".
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      unsaved && !allowed.current && currentLocation.pathname !== nextLocation.pathname,
  );

  // Closing or reloading the page. Here the browser asks with its own text.
  useEffect(() => {
    if (!unsaved) return undefined;
    const ask = (event) => event.preventDefault();
    window.addEventListener('beforeunload', ask);
    return () => window.removeEventListener('beforeunload', ask);
  }, [unsaved]);

  function leave(address) {
    allowed.current = true;
    navigate(address, { replace: true });
    allowed.current = false;
  }

  const stay = () => blocker.state === 'blocked' && blocker.reset();
  const dialog = blocker.state === 'blocked' && (
    <Modal title="Leave without saving?" onClose={stay}>
      <p>Your last changes are not saved. They are lost if you leave this page.</p>
      <div className="header-actions">
        <Button onClick={stay}>Stay here</Button>
        <Button variant="secondary" onClick={() => blocker.proceed()}>
          Leave without saving
        </Button>
      </div>
    </Modal>
  );

  return { dialog, leave };
}
