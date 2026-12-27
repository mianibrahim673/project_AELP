import { AVAILABILITY, MAX_RATE, MIN_RATE } from '../config/freelancing.js';
import { INDUSTRIES } from '../config/industries.js';
import { LANGUAGES } from '../config/languages.js';
import { WEEKDAYS } from '../config/weekdays.js';
import { isTime } from '../utils/day.js';
import { readTags } from '../utils/tags.js';
import { HttpError } from '../utils/httpError.js';
import { nameProblem, text } from '../utils/text.js';
import { lengthProblem, optionalProblem, refuseProblems } from './fields.js';

// Every function here returns only the known fields. Anything else that was sent, such as roles,
// email or verified, is ignored.

const WEBSITE_PROBLEM = 'Enter a full address, for example https://example.com';

// Returns the full address, an empty text when none was given, or null when it is not allowed.
// Only http and https, because a link such as javascript:... would run code in a visitor's browser.
function readWebsite(value) {
  const website = text(value);
  if (!website) return '';
  if (website.length > 200 || !/^https?:\/\//i.test(website) || !URL.canParse(website)) return null;

  const url = new URL(website);
  const isPlain = !url.username && !url.password && url.hostname.includes('.');
  return isPlain ? url.href : null;
}

export function parseInstructorProfile(body) {
  const fullName = text(body?.fullName);
  const headline = text(body?.headline);
  const bio = text(body?.bio);
  const language = text(body?.language);
  const website = readWebsite(body?.website);

  refuseProblems({
    fullName: nameProblem(fullName),
    headline: lengthProblem(headline, 3, 80),
    bio: lengthProblem(bio, 20, 1000),
    language: LANGUAGES.includes(language) ? null : 'Choose a language',
    website: website === null ? WEBSITE_PROBLEM : null,
  });

  return { fullName, details: { headline, bio, language, website } };
}

const MAX_ITEMS = 10;
const FIRST_YEAR = 1950;
const isYear = (value) => Number.isInteger(value) && value >= FIRST_YEAR && value <= new Date().getFullYear();

// Reads a list such as qualifications. Returns { items, problem }.
// read: returns { item, problem } for one entry. sameAs: what makes two items the same.
function readItems(value, noun, read, sameAs) {
  if (!Array.isArray(value)) return { items: [], problem: `Send a list for ${noun}` };
  if (value.length > MAX_ITEMS) return { items: [], problem: `Add up to ${MAX_ITEMS} entries` };

  const results = value.map(read);
  const wrong = results.findIndex(({ problem }) => problem);
  if (wrong >= 0) return { items: [], problem: `Entry ${wrong + 1}: ${results[wrong].problem}` };

  const items = results.map(({ item }) => item);
  const keys = new Set(items.map((item) => sameAs(item).toLowerCase()));
  return { items, problem: keys.size < items.length ? 'Add each entry only once' : null };
}

function readQualification(value) {
  // The id only connects the entry with a saved one. The controller checks that it is the user's own.
  const item = {
    id: text(value?.id),
    title: text(value?.title),
    institution: text(value?.institution),
    year: value?.year,
  };
  const problem =
    (lengthProblem(item.title, 2, 100) && 'Use 2 to 100 characters for the title') ||
    (lengthProblem(item.institution, 2, 100) && 'Use 2 to 100 characters for the institution') ||
    (!isYear(item.year) && `Use a year from ${FIRST_YEAR} until now`);
  return { item, problem };
}

function readExperience(value) {
  const item = { role: text(value?.role), startYear: value?.startYear, endYear: value?.endYear ?? null };
  const problem =
    (lengthProblem(item.role, 2, 100) && 'Use 2 to 100 characters for the role') ||
    ((!isYear(item.startYear) || !(item.endYear === null || isYear(item.endYear))) &&
      `Use years from ${FIRST_YEAR} until now`) ||
    (item.endYear !== null && item.endYear < item.startYear && 'The last year cannot be before the first year');
  return { item, problem };
}

const readExperienceList = (value) =>
  readItems(value, 'experience', readExperience, (item) => `${item.role}|${item.startYear}|${item.endYear}`);

// All three lists must be sent. A missing one is refused and not read as empty, because an
// empty list deletes what was saved.
export function parseInstructorBackground(body) {
  const qualifications = readItems(
    body?.qualifications,
    'qualifications',
    readQualification,
    (item) => `${item.title}|${item.institution}|${item.year}`,
  );
  const experience = readExperienceList(body?.experience);
  const skills = readTags(body?.skills ?? null);

  refuseProblems({
    qualifications: qualifications.problem,
    experience: experience.problem,
    skills: skills.problem,
  });

  return { qualifications: qualifications.items, experience: experience.items, skills: skills.tags };
}

// The list must be sent, because an empty one deletes what was saved. The problems have the name of
// their day.
export function parseInstructorHours(body) {
  const list = Array.isArray(body?.hours) ? body.hours : null;
  const days = list?.map((one) => one?.day) ?? [];
  if (!list || new Set(days).size !== days.length || !days.every((day) => WEEKDAYS.includes(day))) {
    throw new HttpError(400, 'Send each day of the week at most once');
  }
  const hours = list
    .map(({ day, from, to }) => ({ day, from: text(from), to: text(to) }))
    .sort((a, b) => WEEKDAYS.indexOf(a.day) - WEEKDAYS.indexOf(b.day));

  const problemOf = ({ from, to }) => {
    if (!isTime(from) || !isTime(to)) return 'Choose both times';
    return from < to ? null : 'The end must be later than the start';
  };
  refuseProblems(Object.fromEntries(hours.map((one) => [one.day, problemOf(one)])));
  return hours;
}

export function parseStudentProfile(body) {
  const fullName = text(body?.fullName);
  const city = text(body?.city);
  const education = text(body?.education);
  const about = text(body?.about);
  const teaches = readTags(body?.teaches);
  const learns = readTags(body?.learns);

  refuseProblems({
    fullName: nameProblem(fullName),
    city: optionalProblem(city, 2, 80),
    education: optionalProblem(education, 2, 80),
    about: optionalProblem(about, 20, 1000),
    teaches: teaches.problem,
    learns: learns.problem,
  });

  return { fullName, details: { city, education, about, teaches: teaches.tags, learns: learns.tags } };
}

export function parseFreelancerProfile(body) {
  const fullName = text(body?.fullName);
  const title = text(body?.title);
  const overview = text(body?.overview);
  const hourlyRate = body?.hourlyRate;
  const availability = text(body?.availability);
  const city = text(body?.city);
  const language = text(body?.language);
  const isRate = Number.isInteger(hourlyRate) && hourlyRate >= MIN_RATE && hourlyRate <= MAX_RATE;

  refuseProblems({
    fullName: nameProblem(fullName),
    title: lengthProblem(title, 3, 80),
    overview: lengthProblem(overview, 20, 1000),
    hourlyRate: isRate ? null : `Enter whole rupees from ${MIN_RATE} to ${MAX_RATE}`,
    availability: AVAILABILITY.includes(availability) ? null : 'Choose your availability',
    city: lengthProblem(city, 2, 80),
    language: LANGUAGES.includes(language) ? null : 'Choose your languages',
  });

  return { fullName, details: { title, overview, hourlyRate, availability, city, language } };
}

// Both lists must be sent, for the same reason as in parseInstructorBackground.
export function parseFreelancerBackground(body) {
  const experience = readExperienceList(body?.experience);
  const skills = readTags(body?.skills ?? null);
  refuseProblems({ experience: experience.problem, skills: skills.problem });
  return { experience: experience.items, skills: skills.tags };
}

export function parsePortfolioItem(body) {
  const title = text(body?.title);
  const description = text(body?.description);
  const link = readWebsite(body?.link);
  const skills = readTags(body?.skills);

  refuseProblems({
    title: lengthProblem(title, 2, 80),
    description: lengthProblem(description, 10, 500),
    link: link === null ? WEBSITE_PROBLEM : null,
    skills: skills.problem,
  });

  return { title, description, link, skills: skills.tags };
}

export function parseClientProfile(body) {
  const fullName = text(body?.fullName);
  const companyName = text(body?.companyName);
  const industry = text(body?.industry);
  const location = text(body?.location);
  const about = text(body?.about);

  refuseProblems({
    fullName: nameProblem(fullName),
    companyName: optionalProblem(companyName, 2, 80),
    industry: INDUSTRIES.includes(industry) ? null : 'Choose an industry',
    location: lengthProblem(location, 2, 80),
    about: lengthProblem(about, 20, 1000),
  });

  return { fullName, details: { companyName, industry, location, about } };
}
