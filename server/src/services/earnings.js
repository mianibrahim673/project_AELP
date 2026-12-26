import Payment from '../models/Payment.js';
import { today } from '../utils/day.js';

const MONTHS = 6;

// The instructor's part of a payment.
export const EARNED = { $subtract: ['$price', '$fee'] };

// The last months as texts such as "2026-12", the oldest first. The last one is this month.
function lastMonths() {
  const [year, month] = today().split('-').map(Number);
  // Day 1 in UTC, only to count months back. It never becomes a real moment.
  return Array.from({ length: MONTHS }, (_, index) =>
    new Date(Date.UTC(year, month - MONTHS + index, 1)).toISOString().slice(0, 7),
  );
}

// What an instructor has earned: { total, sales, months, courses }, all in whole rupees.
export async function readEarnings(instructor) {
  const [result] = await Payment.aggregate([
    { $match: { instructor } },
    {
      $facet: {
        months: [
          {
            $group: {
              // A sale on the evening of the last day in UTC is already in the next month in Pakistan.
              _id: { $dateToString: { date: '$createdAt', format: '%Y-%m', timezone: 'Asia/Karachi' } },
              earned: { $sum: EARNED },
            },
          },
        ],
        courses: [
          { $sort: { createdAt: 1, _id: 1 } },
          {
            $group: {
              _id: '$course',
              // The name at the last sale.
              title: { $last: '$courseTitle' },
              sales: { $sum: 1 },
              paid: { $sum: '$price' },
              fee: { $sum: '$fee' },
              earned: { $sum: EARNED },
            },
          },
          { $sort: { earned: -1, _id: 1 } },
        ],
      },
    },
  ]);
  const { courses } = result;
  const byMonth = new Map(result.months.map(({ _id, earned }) => [_id, earned]));
  const add = (name) => courses.reduce((sum, course) => sum + course[name], 0);
  return {
    total: add('earned'),
    sales: add('sales'),
    // Also the months without a sale.
    months: lastMonths().map((month) => ({ month, earned: byMonth.get(month) ?? 0 })),
    courses: courses.map(({ _id, ...course }) => ({ id: _id.toString(), ...course })),
  };
}
