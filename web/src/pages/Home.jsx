import {
  CalendarDays,
  CirclePlay,
  Eye,
  FileText,
  ListChecks,
  TrendingUp,
  Upload,
  Video,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Badge from '../components/Badge.jsx';
import Button from '../components/Button.jsx';
import CourseSearch from '../components/CourseSearch.jsx';
import ExampleGigs from '../components/ExampleGigs.jsx';
import FreelanceCalls from '../components/FreelanceCalls.jsx';
import NewestCourses from '../components/NewestCourses.jsx';
import ProductPreview from '../components/ProductPreview.jsx';
import SiteFooter from '../components/SiteFooter.jsx';
import TrustBar from '../components/TrustBar.jsx';
import VisitorHeader from '../components/VisitorHeader.jsx';
import { ROLES } from '../config/roles.js';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../lib/api.js';

const COURSE_COUNT = 3;
// After this many milliseconds the page stops waiting for the courses.
const COURSE_WAIT = 10000;

// Only what the website can do today.
const FEATURES = [
  {
    id: 'students',
    title: 'Learn at your own pace',
    text: 'For students who want to watch, practise and ask questions in one place.',
    items: [
      { title: 'Video lessons', text: 'Stop anywhere and continue where you left off.', Icon: CirclePlay },
      { title: 'Free previews', text: 'Watch the lessons marked as free before you enroll.', Icon: Eye },
      { title: 'Quizzes', text: 'Check what you know and see your result.', Icon: ListChecks },
      { title: 'Live classes', text: 'Join your instructor at a fixed time and ask questions.', Icon: Video },
    ],
  },
  {
    id: 'instructors',
    title: 'Teach what you know',
    text: 'For instructors who want to build a course and follow how it does.',
    items: [
      { title: 'Course builder', text: 'Arrange videos and files into sections.', Icon: Upload },
      { title: 'Quiz builder', text: 'Write questions and open the quiz when it is ready.', Icon: FileText },
      { title: 'Class planner', text: 'Plan live classes and share the recordings.', Icon: CalendarDays },
      { title: 'Sales and earnings', text: 'See every sale, month by month.', Icon: TrendingUp },
    ],
  },
];

const STEPS = [
  { title: 'Create your account', text: 'Choose a role and confirm your email with a code.' },
  { title: 'Pick a course', text: 'Watch a free preview, then enroll. Paid courses use demo money from your wallet.' },
  { title: 'Start learning', text: 'Watch the lessons, take the quizzes and join the live classes.' },
];

// For everyone. Someone who is logged in does not see the parts about signing up.
export default function Home() {
  const { user } = useAuth();
  const [courses, setCourses] = useState(null);
  // How many courses are published, or null.
  const [total, setTotal] = useState(null);
  const [isFailed, setIsFailed] = useState(false);

  useEffect(() => {
    let isOpen = true;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), COURSE_WAIT);

    api('/courses', { signal: controller.signal })
      .then((found) => {
        if (!isOpen) return;
        setCourses(found.courses.slice(0, COURSE_COUNT));
        setTotal(found.total);
      })
      .catch(() => isOpen && setIsFailed(true))
      .finally(() => clearTimeout(timer));

    return () => {
      isOpen = false;
      controller.abort();
    };
  }, []);

  return (
    <>
      <VisitorHeader />
      <main>
        <div className="hero">
          <div className="hero-inner">
            <div className="hero-text">
              <h1>Learn a skill. Put it to work.</h1>
              <p>Take courses with video lessons, quizzes and live classes. Hiring freelancers here is coming soon.</p>
              <CourseSearch isLarge />
              <div className="hero-actions">
                <Button to="/courses" className="button-large">
                  Start learning
                </Button>
                <Button to="/freelance" variant="secondary" className="button-large">
                  Hire top talent
                </Button>
              </div>
            </div>
            <ProductPreview />
          </div>
        </div>

        <TrustBar total={total} />

        <div className="home">
          <NewestCourses courses={courses} isFailed={isFailed} isVisitor={!user} />

          {FEATURES.map(({ id, title, text, items }) => (
            <section key={id} className="home-section feature-row" aria-labelledby={`${id}-title`}>
              <div>
                <h2 id={`${id}-title`}>{title}</h2>
                <p className="muted">{text}</p>
              </div>
              <ul>
                {items.map(({ title: name, text: about, Icon }) => (
                  <li key={name}>
                    <Icon size={24} strokeWidth={1.8} aria-hidden="true" />
                    <div>
                      <h3>{name}</h3>
                      <p className="muted">{about}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}

          <section className="home-section" aria-labelledby="steps-title">
            <h2 id="steps-title">How it works</h2>
            <ol className="home-steps">
              {STEPS.map(({ title, text }) => (
                <li key={title}>
                  <h3>{title}</h3>
                  <p className="muted">{text}</p>
                </li>
              ))}
            </ol>
          </section>

          {!user && (
            <section className="home-section" aria-labelledby="roles-title">
              <h2 id="roles-title">Choose how you start</h2>
              <ul className="home-roles">
                {ROLES.map(({ value, label, summary, Icon }) => (
                  <li key={value} className="card">
                    <span className="icon-tile icon-tile-blue">
                      <Icon size={22} aria-hidden="true" />
                    </span>
                    <h3>
                      <Link to={`/signup/${value}`}>{label}</Link>
                    </h3>
                    <p className="muted">{summary}</p>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="home-section" aria-labelledby="gigs-title">
            <Badge tone="gold">Coming soon</Badge>
            <h2 id="gigs-title">Freelance jobs</h2>
            <p className="muted section-text">
              Clients will post projects and freelancers will offer gigs. Both can already set up their profiles.
            </p>
            <ExampleGigs />
            <FreelanceCalls />
          </section>

          <section className="home-section exchange" aria-labelledby="exchange-title">
            <Badge tone="gold">Coming soon</Badge>
            <h2 id="exchange-title">Skill exchange</h2>
            <p className="muted">Teach a skill you know and learn another one in return.</p>
          </section>

          {!user && (
            <section className="home-start" aria-labelledby="start-title">
              <div>
                <h2 id="start-title">Ready to learn something new?</h2>
                <p>Create your account and choose how you want to begin.</p>
              </div>
              <Button to="/signup" className="button-large">
                Sign up
              </Button>
            </section>
          )}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
