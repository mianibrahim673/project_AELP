import { LANGUAGES } from '../config/languages.js';
import { HttpError } from '../utils/httpError.js';
import { nameProblem, text } from '../utils/text.js';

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

// Returns only the known fields. Anything else that was sent, such as roles or verified, is ignored.
export function parseInstructorProfile(body) {
  const fields = {};
  const fullName = text(body?.fullName);
  const headline = text(body?.headline);
  const bio = text(body?.bio);
  const language = text(body?.language);
  const website = readWebsite(body?.website);

  const problem = nameProblem(fullName);
  if (problem) fields.fullName = problem;
  if (headline.length < 3 || headline.length > 80) fields.headline = 'Use 3 to 80 characters';
  if (bio.length < 20 || bio.length > 1000) fields.bio = 'Use 20 to 1000 characters';
  if (!LANGUAGES.includes(language)) fields.language = 'Choose a language';
  if (website === null) fields.website = 'Enter a full address, for example https://example.com';

  if (Object.keys(fields).length > 0) {
    throw new HttpError(400, 'Please check the form', fields);
  }

  return { fullName, details: { headline, bio, language, website } };
}
