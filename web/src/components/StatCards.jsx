import { Link } from 'react-router-dom';

// Short numbers at the top of a dashboard. Each card opens the page behind its number.
// items: [{ to, label, value, Icon, tone }]. tone: blue, green, gold or ink
export default function StatCards({ items }) {
  return (
    <ul className="stat-row">
      {items.map(({ to, label, value, Icon, tone }) => (
        <li key={label} className="card stat">
          <span className={`icon-tile icon-tile-${tone}`}>
            <Icon size={20} aria-hidden="true" />
          </span>
          <div>
            <Link to={to}>{label}</Link>
            <strong>{value}</strong>
          </div>
        </li>
      ))}
    </ul>
  );
}
