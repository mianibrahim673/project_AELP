import { WEEKDAYS } from '../config/weekdays.js';
import { timeText } from '../lib/format.js';

// The weekly hours of an instructor for students. Without any hours it shows nothing.
export default function HoursSection({ hours }) {
  if (hours.length === 0) return null;
  return (
    <>
      <h4>Weekly hours (Pakistan time)</h4>
      <ul>
        {WEEKDAYS.flatMap(({ value, label }) =>
          hours
            .filter(({ day }) => day === value)
            .map(({ from, to }) => (
              <li key={value}>
                {label}: {timeText(from)} to {timeText(to)}
              </li>
            )),
        )}
      </ul>
    </>
  );
}
