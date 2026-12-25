import { PRICE_RULES } from '../config/courses.js';
import { text } from '../utils/text.js';
import { dayProblem, refuseProblems } from './fields.js';

const { minPrice, maxPrice } = PRICE_RULES;

// price: null while it is not chosen, 0 for a free course, otherwise whole rupees.
// A missing price is refused and not read as null, because null deletes what was saved.
function priceProblem(price) {
  if (price === null || price === 0) return null;
  if (Number.isInteger(price) && price >= minPrice && price <= maxPrice) return null;
  return `Enter whole rupees from ${minPrice.toLocaleString('en-US')} to ${maxPrice.toLocaleString('en-US')}`;
}

export function parseCoursePrice(body, savedDay) {
  const price = body?.price;
  const publishOn = text(body?.publishOn);

  refuseProblems({
    price: priceProblem(price),
    publishOn: dayProblem(publishOn, savedDay),
  });

  return { price, publishOn: publishOn || null };
}
