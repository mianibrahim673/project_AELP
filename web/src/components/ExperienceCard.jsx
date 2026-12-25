import { FIRST_YEAR, yearsText } from '../lib/format.js';
import Field from './Field.jsx';
import ItemsCard from './ItemsCard.jsx';
import YearField from './YearField.jsx';

// A number field gives text. The server accepts only numbers.
const clean = ({ role, startYear, endYear }) => ({
  role: role.trim(),
  startYear: Number(startYear),
  endYear: endYear === null ? null : Number(endYear),
});

// The list of work experience, for instructors and freelancers.
export default function ExperienceCard({ items, onChange, error }) {
  return (
    <ItemsCard
      title="Experience"
      noun="experience"
      items={items}
      onChange={onChange}
      error={error}
      newItem={{ role: '', startYear: '', endYear: null }}
      clean={clean}
      renderItem={(item) => ({ title: item.role, text: yearsText(item) })}
      renderFields={(item, set) => (
        <>
          <Field
            label="Role"
            placeholder="Frontend developer, Systems Limited"
            required
            minLength={2}
            maxLength={100}
            value={item.role}
            onChange={(event) => set({ role: event.target.value })}
          />
          <YearField
            label="From year"
            value={item.startYear}
            onChange={(event) => set({ startYear: event.target.value })}
          />
          <label className="checkbox">
            <input
              type="checkbox"
              checked={item.endYear === null}
              onChange={(event) => set({ endYear: event.target.checked ? null : '' })}
            />
            I still do this
          </label>
          {item.endYear !== null && (
            <YearField
              label="To year"
              min={item.startYear || FIRST_YEAR}
              value={item.endYear}
              onChange={(event) => set({ endYear: event.target.value })}
            />
          )}
        </>
      )}
    />
  );
}
