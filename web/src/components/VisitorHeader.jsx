import { useAuth } from '../context/AuthContext.jsx';
import { landingPath } from '../lib/landing.js';
import Button from './Button.jsx';
import PublicHeader from './PublicHeader.jsx';

// The header of the pages that everyone can open.
export default function VisitorHeader() {
  const { user } = useAuth();
  return (
    <PublicHeader>
      <Button to="/courses" variant="text">
        Courses
      </Button>
      {user ? (
        <Button to={landingPath(user)}>Go to dashboard</Button>
      ) : (
        <>
          <Button to="/login" variant="secondary">
            Log in
          </Button>
          <Button to="/signup">Sign up</Button>
        </>
      )}
    </PublicHeader>
  );
}
