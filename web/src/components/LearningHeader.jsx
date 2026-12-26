import Tabs from './Tabs.jsx';

const TABS = [
  { to: '/student/learning', label: 'In progress' },
  { to: '/student/learning/completed', label: 'Completed' },
  { to: '/student/learning/wishlist', label: 'Wishlist' },
];

// The top of the three pages of "My learning".
export default function LearningHeader() {
  return (
    <>
      <h1>My learning</h1>
      <p className="muted">Pick up where you left off.</p>
      <Tabs label="My learning" items={TABS} />
    </>
  );
}
