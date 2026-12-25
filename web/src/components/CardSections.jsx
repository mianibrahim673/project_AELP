import { yearsText } from '../lib/format.js';
import TagList from './TagList.jsx';

// Parts of the cards that other users see. An empty part shows nothing.

export function SkillsSection({ skills }) {
  if (skills.length === 0) return null;
  return (
    <>
      <h4>Skills</h4>
      <TagList tags={skills} />
    </>
  );
}

export function ExperienceSection({ experience }) {
  if (experience.length === 0) return null;
  return (
    <>
      <h4>Experience</h4>
      <ul>
        {experience.map((item) => (
          <li key={`${item.role}|${item.startYear}|${item.endYear}`}>
            {item.role}, {yearsText(item)}
          </li>
        ))}
      </ul>
    </>
  );
}
