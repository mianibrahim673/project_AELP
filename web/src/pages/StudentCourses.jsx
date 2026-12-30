import CourseBrowser from '../components/CourseBrowser.jsx';
import { useLoad } from '../lib/useLoad.js';

const PATHS = ['/student/learning'];

export default function StudentCourses() {
  // Only for the progress on the cards. The list also works without it.
  const { data } = useLoad(PATHS);
  return (
    <>
      <h1>Courses</h1>
      <p className="muted">Find your next course.</p>
      <CourseBrowser base="/student/courses" enrolled={data?.[0].courses} />
    </>
  );
}
