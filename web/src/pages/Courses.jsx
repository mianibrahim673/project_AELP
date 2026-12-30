import CourseBrowser from '../components/CourseBrowser.jsx';
import SiteFooter from '../components/SiteFooter.jsx';
import VisitorHeader from '../components/VisitorHeader.jsx';

// For everyone, also without an account.
export default function Courses() {
  return (
    <>
      <VisitorHeader />
      <main className="page">
        <h1>Browse courses</h1>
        <p className="muted">Find a course by title, topic or instructor.</p>
        <CourseBrowser base="/courses" />
      </main>
      <SiteFooter />
    </>
  );
}
