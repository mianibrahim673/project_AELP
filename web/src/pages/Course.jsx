import CourseDetails from '../components/CourseDetails.jsx';
import SiteFooter from '../components/SiteFooter.jsx';
import VisitorHeader from '../components/VisitorHeader.jsx';

// For everyone, also without an account.
export default function Course() {
  return (
    <>
      <VisitorHeader />
      <main className="page">
        <CourseDetails base="/courses" />
      </main>
      <SiteFooter />
    </>
  );
}
