import { Circle, CircleCheck } from 'lucide-react';
import { useLoad } from '../lib/useLoad.js';
import Badge from './Badge.jsx';
import Button from './Button.jsx';
import Card from './Card.jsx';
import LoadState from './LoadState.jsx';

// What a freelancer or a client can do today: complete the profile. isDone gets the saved profile.
const ROLES = {
  freelancer: {
    paths: ['/profile/freelancer'],
    steps: [
      { label: 'Add a photo', isDone: ({ photoUrl }) => photoUrl },
      { label: 'Write your title and overview', isDone: ({ title, overview }) => title && overview },
      { label: 'List your skills', isDone: ({ skills }) => skills.length > 0 },
      { label: 'Show your work in the portfolio', isDone: ({ portfolio }) => portfolio.length > 0 },
    ],
    soon: { title: 'Freelance jobs', text: 'Finding projects is not ready yet. Your profile will be used there.' },
  },
  client: {
    paths: ['/profile/client'],
    steps: [
      { label: 'Add a photo or logo', isDone: ({ photoUrl }) => photoUrl },
      { label: 'Add your company name', isDone: ({ companyName }) => companyName },
      { label: 'Choose your industry', isDone: ({ industry }) => industry },
      { label: 'Tell freelancers about your company', isDone: ({ about }) => about },
    ],
    soon: { title: 'Hiring freelancers', text: 'Posting projects is not ready yet. Your profile will be used there.' },
  },
};

// role: freelancer or client
export default function ProfileOverview({ role }) {
  const { paths, steps, soon } = ROLES[role];
  const { data, message, retry } = useLoad(paths);
  if (!data) return <LoadState message={message} onRetry={retry} />;

  const [{ profile }] = data;
  const done = steps.filter(({ isDone }) => isDone(profile)).length;
  return (
    <div className="work-layout">
      <Card title={done === steps.length ? 'Your profile is complete' : 'Complete your profile'}>
        <p className="muted">
          {done} of {steps.length} steps are done
        </p>
        <progress max={steps.length} value={done} aria-label="Steps of your profile" />
        <ul className="checklist overview-steps">
          {steps.map(({ label, isDone }) => {
            const Icon = isDone(profile) ? CircleCheck : Circle;
            return (
              <li key={label} className={isDone(profile) ? 'done' : ''}>
                <Icon size={20} aria-hidden="true" />
                <span>
                  {label}
                  {isDone(profile) && <span className="visually-hidden">, done</span>}
                </span>
              </li>
            );
          })}
        </ul>
        <Button to={`/${role}/settings`} className="card-button">
          {done === steps.length ? 'Edit profile' : 'Continue your profile'}
        </Button>
      </Card>
      <Card>
        <Badge tone="gold">Coming soon</Badge>
        <h2 className="soon-title">{soon.title}</h2>
        <p className="muted">{soon.text}</p>
      </Card>
    </div>
  );
}
