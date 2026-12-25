import { INDUSTRIES } from '../config/industries.js';
import { LANGUAGES } from '../config/languages.js';
import { HttpError } from '../utils/httpError.js';
import { readTags } from '../utils/tags.js';
import { nameProblem, text } from '../utils/text.js';

// Every function here returns only the known fields. Anything else that was sent, such as roles,
// email or verified, is ignored.

const lengthProblem = (value, min, max) =>
  value.length < min || value.length > max ? `Use ${min} to ${max} characters` : null;

// The same for a field that may stay empty.
const optionalProblem = (value, min, max) => (value ? lengthProblem(value, min, max) : null);

// problems: a message for each field, or null when the field is fine.
function refuseProblems(problems) {
  const fields = Object.fromEntries(Object.entries(problems).filter(([, problem]) => problem));
  if (Object.keys(fields).length > 0) {
    throw new HttpError(400, 'Please check the form', fields);
  }
}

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
    website: website === null ? 'Enter a full address, for example https://example.com' : null,
  });

  return { fullName, details: { headline, bio, language, website } };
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
