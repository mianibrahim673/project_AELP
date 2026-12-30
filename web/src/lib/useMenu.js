import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';

// A menu that is closed at first. It closes after a link, a click outside and the Escape key.
// area: the ref of the element around the button and the menu.
export function useMenu() {
  const { key } = useLocation();
  const area = useRef(null);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => setIsOpen(false), [key]);

  useEffect(() => {
    if (!isOpen) return undefined;
    function handleKey(event) {
      if (event.key !== 'Escape') return;
      setIsOpen(false);
      // The focus must not stay on a link that is gone.
      area.current?.querySelector('[aria-expanded]')?.focus();
    }
    const handleClick = (event) => {
      if (!area.current?.contains(event.target)) setIsOpen(false);
    };
    window.addEventListener('keydown', handleKey);
    window.addEventListener('pointerdown', handleClick);
    return () => {
      window.removeEventListener('keydown', handleKey);
      window.removeEventListener('pointerdown', handleClick);
    };
  }, [isOpen]);

  return { area, isOpen, toggle: () => setIsOpen((current) => !current) };
}
