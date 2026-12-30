import { Check } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Badge from '../components/Badge.jsx';
import Button from '../components/Button.jsx';
import Card from '../components/Card.jsx';
import NewestCourses from '../components/NewestCourses.jsx';
import SkillLoop from '../components/SkillLoop.jsx';
import VisitorHeader from '../components/VisitorHeader.jsx';
import { PRODUCT_NAME } from '../config/brand.js';
import { ROLES } from '../config/roles.js';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../lib/api.js';
import { landingPath } from '../lib/landing.js';

const COURSE_COUNT = 3;
// After this many milliseconds the page stops waiting for the courses.
const COURSE_WAIT = 10000;

// Only what the website can do today.
const READY = [
  {
    title: 'For students',
    points: [
      'Watch video lessons and keep track of your progress',
      'Try the free preview lessons before you enrol',
      'Take quizzes and see your result',
      'Join live classes with your instructor',
      'Pay for courses from your wallet, with demo money for now',
    ],
  },
  {
    title: 'For instructors',
    points: [
      'Build a course from video lessons and files',
      'Set your own price and publish after a review',
      'Write quizzes for your students',
      'Plan live classes and share the recordings',
      'Follow your sales and earnings',
    ],
  },
];

const COMING_SOON = [
  { title: 'Skill exchange', text: 'Teach a skill you know and learn another one in return.' },
  { title: 'Freelance jobs', text: 'Clients post projects, and freelancers find work that fits their skills.' },
];

// What each role can do today. ROLES also describes what comes later.
const ROLE_TEXTS = {
  student: 'Find a course and start learning.',
  freelancer: 'Set up your profile and portfolio. Jobs are coming soon.',
  client: 'Set up your company profile. Hiring is coming soon.',
  instructor: 'Create courses and teach live classes.',
};

// For everyone. Someone who is logged in does not see the parts about signing up.
export default function Home() {
  const { user } = useAuth();
  const [courses, setCourses] = useState(null);
  const [isFailed, setIsFailed] = useState(false);

  useEffect(() => {
    let isOpen = true;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), COURSE_WAIT);

    api('/courses', { signal: controller.signal })
      .then((found) => isOpen && setCourses(found.courses.slice(0, COURSE_COUNT)))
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
        <div className="home-hero">
          <div className="home-hero-inner">
            <div>
              <h1>Learn, exchange skills and find freelance work</h1>
              <p>{PRODUCT_NAME} brings your courses, your skills and your work together in one place.</p>
              <div className="home-actions">
                <Button to="/courses">Browse courses</Button>
                {user ? (
                  <Button to={landingPath(user)} variant="secondary">
                    Go to dashboard
                  </Button>
                ) : (
                  <Button to="/signup" variant="secondary">
                    Sign up
                  </Button>
                )}
              </div>
            </div>
            <SkillLoop />
          </div>
        </div>

        <div className="page">
          <NewestCourses courses={courses} isFailed={isFailed} isVisitor={!user} />

          <section className="home-section" aria-labelledby="ready-title">
            <h2 id="ready-title">What you can do today</h2>
            <div className="home-pair">
              {READY.map(({ title, points }) => (
                <div key={title} className="card">
                  <h3>{title}</h3>
                  <ul className="home-points">
                    {points.map((point) => (
                      <li key={point}>
                        <Check size={18} aria-hidden="true" />
                        {point}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>

          {!user && (
            <section className="home-section" aria-labelledby="roles-title">
              <h2 id="roles-title">Choose how you start</h2>
              <p className="muted">Pick the role that fits what you want to do.</p>
              <ul className="home-pair home-roles">
                {ROLES.map(({ value, label, Icon }) => (
                  <li key={value}>
                    <Link to={`/signup/${value}`} className="role-card">
                      <span className="role-icon">
                        <Icon size={20} aria-hidden="true" />
                      </span>
                      <span className="role-text">
                        <strong>{label}</strong>
                        <span className="muted">{ROLE_TEXTS[value]}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="home-section" aria-labelledby="soon-title">
            <h2 id="soon-title">What comes next</h2>
            <div className="home-pair">
              {COMING_SOON.map(({ title, text }) => (
                <div key={title} className="card">
                  <Badge tone="gold">Coming soon</Badge>
                  <h3 className="home-soon-title">{title}</h3>
                  <p className="muted home-last">{text}</p>
                </div>
              ))}
            </div>
          </section>

          {!user && (
            <Card title={`Start with ${PRODUCT_NAME}`} className="home-start">
              <p>Create your account and choose how you want to begin.</p>
              <Button to="/signup">Sign up</Button>
            </Card>
          )}
        </div>
      </main>
      <footer className="home-footer">
        <span>{PRODUCT_NAME}, a final-year project</span>
        <Link to="/courses">Courses</Link>
        {!user && <Link to="/login">Log in</Link>}
      </footer>
    </>
  );
}
