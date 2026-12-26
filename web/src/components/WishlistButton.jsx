import { Heart } from 'lucide-react';
import { useState } from 'react';
import { api, errorMessage } from '../lib/api.js';
import Button from './Button.jsx';

// Saves the course for later, or takes it out again. onChange gets the new choice.
export default function WishlistButton({ courseId, inWishlist, onChange }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function toggle() {
    setMessage('');
    setBusy(true);
    try {
      const method = inWishlist ? 'DELETE' : 'PUT';
      onChange((await api(`/student/wishlist/${courseId}`, { method })).inWishlist);
    } catch (error) {
      setMessage(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Button variant="secondary" className="button-block" disabled={busy} onClick={toggle}>
        <Heart size={18} aria-hidden="true" fill={inWishlist ? 'currentColor' : 'none'} />
        {inWishlist ? 'Remove from wishlist' : 'Add to wishlist'}
      </Button>
      {message && (
        <p className="form-error small" role="alert">
          {message}
        </p>
      )}
    </>
  );
}
