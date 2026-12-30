import { BadgeCheck, CirclePlay, Undo2, Video } from 'lucide-react';

// A small number would say the opposite of what this bar is for.
const ENOUGH_COURSES = 10;

// Only facts that the server really takes care of. The refund rule is in server/src/config/refunds.js.
// total: how many courses are published, or null when it is not known.
export default function TrustBar({ total }) {
  const facts = [
    {
      title: total >= ENOUGH_COURSES ? `${total} courses, all reviewed` : 'Reviewed courses',
      text: 'Our staff check every course before it is published.',
      Icon: BadgeCheck,
    },
    { title: 'Free previews', text: 'Watch the lessons that an instructor opened for everyone.', Icon: CirclePlay },
    { title: 'Live classes', text: 'Meet your instructor at a fixed time and ask questions.', Icon: Video },
    { title: '7 days to ask for a refund', text: 'With less than 30% of the lessons done.', Icon: Undo2 },
  ];
  return (
    <section className="trust" aria-label="What you can count on">
      <ul>
        {facts.map(({ title, text, Icon }) => (
          <li key={title}>
            <Icon size={24} strokeWidth={1.8} aria-hidden="true" />
            <div>
              <strong>{title}</strong>
              <span className="muted small">{text}</span>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
