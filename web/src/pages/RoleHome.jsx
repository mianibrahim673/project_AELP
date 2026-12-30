import InstructorOverview from '../components/InstructorOverview.jsx';
import ProfileOverview from '../components/ProfileOverview.jsx';
import StudentOverview from '../components/StudentOverview.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const OVERVIEWS = {
  student: { text: 'Here is where you are with your courses.', Overview: StudentOverview },
  instructor: { text: 'Here is how your courses are doing.', Overview: InstructorOverview },
  freelancer: { text: 'Get your profile ready.', Overview: ProfileOverview },
  client: { text: 'Get your company profile ready.', Overview: ProfileOverview },
};

// The first page after login. It only uses what other pages already load.
export default function RoleHome({ role }) {
  const { user } = useAuth();
  const { text, Overview } = OVERVIEWS[role.value];
  return (
    <>
      <h1>Welcome, {user.fullName}</h1>
      <p className="muted">{text}</p>
      <Overview role={role.value} />
    </>
  );
}
