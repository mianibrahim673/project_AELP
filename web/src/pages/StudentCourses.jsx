import CourseBrowser from '../components/CourseBrowser.jsx';

export default function StudentCourses() {
  return (
    <>
      <h1>Courses</h1>
      <p className="muted">Find your next course.</p>
      <CourseBrowser base="/student/courses" />
    </>
  );
}
