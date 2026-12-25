import { NavLink } from 'react-router-dom';

// Links between the parts of one page. items: [{ to, label }]
export default function Tabs({ label, items }) {
  return (
    <nav className="tabs" aria-label={label}>
      {items.map((item) => (
        <NavLink key={item.to} to={item.to} end>
          {item.label}
        </NavLink>
      ))}
    </nav>
  );
}
