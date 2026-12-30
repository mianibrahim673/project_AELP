import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';

// Vite turns the pages into code that Node can run. Nothing is started on a port.
let vite;
let MemoryRouter;
const load = async (path) => (await vite.ssrLoadModule(path)).default;
const show = (element) => renderToStaticMarkup(createElement(MemoryRouter, null, element));

before(async () => {
  vite = await createServer({
    root: fileURLToPath(new URL('..', import.meta.url)),
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    // The pages and the tests must share one copy of the router.
    ssr: { noExternal: ['react-router-dom', 'react-router'], resolve: { conditions: ['module-sync'] } },
    optimizeDeps: { noDiscovery: true },
    appType: 'custom',
    logLevel: 'error',
  });
  ({ MemoryRouter } = await vite.ssrLoadModule('react-router-dom'));
});

after(() => vite.close());

describe('The home page', () => {
  let html;

  before(async () => {
    const { AuthProvider } = await vite.ssrLoadModule('/src/context/AuthContext.jsx');
    html = show(createElement(AuthProvider, null, createElement(await load('/src/pages/Home.jsx'))));
  });

  test('has one main heading and links to the courses and to the sign-up of every role', () => {
    assert.equal(html.match(/<h1/g).length, 1);
    for (const path of ['/courses', '/freelance', '/login', '/signup', '/signup/student', '/signup/freelancer', '/signup/client', '/signup/instructor']) {
      assert.ok(html.includes(`href="${path}"`), path);
    }
  });

  test('says that skill exchange and freelance jobs are not ready', () => {
    assert.match(html, /Coming soon<\/span><h2[^>]*>Skill exchange/);
    assert.match(html, /Coming soon<\/span><h2[^>]*>Freelance jobs/);
  });

  test('has no link to the staff login', () => {
    assert.doesNotMatch(html, /\/staff|\/admin|staff login/i);
  });

  test('does not promise what does not exist, or show the state of the server', () => {
    assert.doesNotMatch(html, /certificate|grading|Server status/i);
  });
});

describe('The example gigs', () => {
  test('are marked as examples and lead nowhere', async () => {
    const html = show(createElement(await load('/src/components/ExampleGigs.jsx')));
    assert.match(html, /Coming soon, example gigs/);
    assert.doesNotMatch(html, /<a |<button|lucide-star/i);
  });
});

describe('The facts below the hero', () => {
  let TrustBar;

  before(async () => {
    TrustBar = await load('/src/components/TrustBar.jsx');
  });

  test('have the number of courses only when there are enough', () => {
    assert.match(show(createElement(TrustBar, { total: 12 })), /12 courses/);
    for (const total of [3, null]) assert.doesNotMatch(show(createElement(TrustBar, { total })), /\d courses/);
  });

  test('have the refund rule of the server', async () => {
    const { REFUND_RULES } = await import('../../server/src/config/refunds.js');
    const html = show(createElement(TrustBar, { total: null }));
    assert.ok(html.includes(`${REFUND_RULES.withinDays} days`));
    assert.ok(html.includes(`${REFUND_RULES.belowPercent}%`));
  });
});

describe('The newest courses', () => {
  let NewestCourses;
  const view = (props) => show(createElement(NewestCourses, props));

  before(async () => {
    NewestCourses = await load('/src/components/NewestCourses.jsx');
  });

  test('are shown with a link to each course', () => {
    const course = { id: 'a1', title: 'React from zero', instructor: 'Sara', level: 'Beginner', price: 0 };
    const html = view({ courses: [course] });
    assert.match(html, /href="\/courses\/a1"[^>]*>React from zero/);
    assert.match(html, /See all courses/);
  });

  test('have a friendly text when there are none', () => {
    const html = view({ courses: [] });
    assert.match(html, /first courses are on their way/);
    assert.doesNotMatch(html, /Loading|See all courses/);
  });

  test('stop loading and link to all courses when they could not be loaded', () => {
    const html = view({ courses: null, isFailed: true });
    assert.match(html, /href="\/courses"/);
    assert.doesNotMatch(html, /Loading/);
  });
});
