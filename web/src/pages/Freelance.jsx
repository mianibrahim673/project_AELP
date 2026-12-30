import Badge from '../components/Badge.jsx';
import ExampleGigs from '../components/ExampleGigs.jsx';
import FreelanceCalls from '../components/FreelanceCalls.jsx';
import SiteFooter from '../components/SiteFooter.jsx';
import VisitorHeader from '../components/VisitorHeader.jsx';

const SIDES = [
  {
    title: 'For clients',
    now: 'Set up your company profile: name, industry, location and a short text.',
    later: 'Post a project and choose a freelancer.',
  },
  {
    title: 'For freelancers',
    now: 'Set up your title, skills, hourly rate and portfolio.',
    later: 'Offer gigs and find projects that fit your skills.',
  },
];

// Freelancing is not on the server yet. This page shows the plan and what already works.
export default function Freelance() {
  return (
    <>
      <VisitorHeader />
      <main>
        <div className="hero">
          <div className="hero-inner hero-narrow">
            <div className="hero-text">
              <Badge tone="gold">Coming soon</Badge>
              <h1>Find the right talent for your project</h1>
              <p>Hiring is not open yet. Clients and freelancers can already set up their profiles, so they are ready when it starts.</p>
              <FreelanceCalls />
            </div>
          </div>
        </div>
        <div className="home">
          <section className="home-section" aria-labelledby="gigs-title">
            <h2 id="gigs-title">What gigs will look like</h2>
            <ExampleGigs />
          </section>
          <section aria-labelledby="sides-title">
            <h2 id="sides-title">What works today, and what comes next</h2>
            <ul className="home-soon">
              {SIDES.map(({ title, now, later }) => (
                <li key={title}>
                  <h3>{title}</h3>
                  <dl>
                    <dt>Today</dt>
                    <dd>{now}</dd>
                    <dt>Coming soon</dt>
                    <dd>{later}</dd>
                  </dl>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
