import { Ellipsis } from 'lucide-react';
import { NavLink, useLocation } from 'react-router-dom';
import { useMenu } from '../lib/useMenu.js';

const MAIN = 4;

// The menu at the bottom of a phone. Larger screens have the links at the top or at the side.
// items: [{ to, label, short, end, Icon, count }]. More than five: the others are behind "More".
export default function BottomNav({ label, items }) {
  const { area, isOpen, toggle } = useMenu();
  const { pathname } = useLocation();
  const main = items.length > MAIN + 1 ? items.slice(0, MAIN) : items;
  const others = items.slice(main.length);
  const isOther = others.some(({ to }) => pathname.startsWith(to));
  return (
    <nav className="bottom-nav" aria-label={label} ref={area}>
      {others.length > 0 && (
        <div id="more-menu" className="bottom-more" hidden={!isOpen}>
          {others.map(({ to, label: name, Icon, count }) => (
            <NavLink key={to} to={to} className="menu-row">
              <Icon size={20} aria-hidden="true" />
              {count > 0 ? `${name} (${count})` : name}
            </NavLink>
          ))}
        </div>
      )}
      {main.map(({ to, label: name, short, end, Icon }) => (
        <NavLink key={to} to={to} end={end} className="bottom-link">
          <Icon size={22} aria-hidden="true" />
          {short ?? name}
        </NavLink>
      ))}
      {others.length > 0 && (
        <button
          type="button"
          className={`bottom-link ${isOther ? 'active' : ''}`.trim()}
          aria-expanded={isOpen}
          aria-controls="more-menu"
          onClick={toggle}
        >
          <Ellipsis size={22} aria-hidden="true" />
          More
        </button>
      )}
    </nav>
  );
}
