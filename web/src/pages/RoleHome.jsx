import Card from '../components/Card.jsx';
import { useAuth } from '../context/AuthContext.jsx';

// A simple first page. Each role gets its full dashboard in a later story.
export default function RoleHome({ role }) {
  const { user } = useAuth();

  return (
    <>
      <h1>Welcome, {user.fullName}</h1>
      <p className="muted">You are logged in as {user.email}.</p>
      <Card title={`${role.label} dashboard`}>
        <p className="muted">{role.summary}. Your tools will appear here as they are built.</p>
      </Card>
    </>
  );
}
