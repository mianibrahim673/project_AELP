import { monthName, rupees } from '../lib/format.js';

// One bar for each month. months: [{ month: "2026-12", earned }]. Every bar has its number as text,
// so nobody has to guess it from the height, and a screen reader reads the chart as a list.
export default function MonthChart({ months }) {
  const highest = Math.max(...months.map(({ earned }) => earned), 1);
  return (
    <ul className="month-chart">
      {months.map(({ month, earned }) => (
        <li key={month}>
          <span className="month-value">{rupees(earned)}</span>
          <span className="month-bar" aria-hidden="true" style={{ height: `${(earned / highest) * 160}px` }} />
          <span className="muted small month-label">{monthName(month)}</span>
        </li>
      ))}
    </ul>
  );
}
