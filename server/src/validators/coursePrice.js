import { PRICE_RULES } from '../config/courses.js';
import { isDay, today } from '../utils/day.js';
import { text } from '../utils/text.js';
import { refuseProblems } from './fields.js';

const { minPrice, maxPrice } = PRICE_RULES;

// price: null while it is not chosen, 0 for a free course, otherwise whole rupees.
// A missing price is refused and not read as null, because null deletes what was saved.
function priceProblem(price) {
  if (price === null || price === 0) return null;
  if (Number.isInteger(price) && price >= minPrice && price <= maxPrice) return null;
  return `Enter whole rupees from ${minPrice.toLocaleString('en-US')} to ${maxPrice.toLocaleString('en-US')}`;
}

// saved: the day that the course has already. It may stay after it has passed.
function dayProblem(day, saved) {
  if (!day || day === saved) return null;
  if (!isDay(day)) return 'Choose a real date';
  return day < today() ? 'Choose today or a later day' : null;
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
