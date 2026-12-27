// A day without a time is a text such as "2026-12-31". It means that day in Pakistan. A Date would
// also have a time, and could show the day before or after in another time zone.
const pakistan = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Karachi',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

// The day in Pakistan at this moment. Two of these texts can be compared with < and >.
export function today(now = new Date()) {
  const parts = Object.fromEntries(pakistan.formatToParts(now).map(({ type, value }) => [type, value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}

const clock = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Karachi',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

// "18:05", the time in Pakistan at a moment.
export const clockInPakistan = (moment) => clock.format(moment);

// Whether a text is a day that exists. "2026-02-30" does not.
export function isDay(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

// Whether a text is a time such as "18:30".
export const isTime = (value) => /^([01]\d|2[0-3]):[0-5]\d$/.test(value);

// The exact moment of a day and time in Pakistan. Its clocks are 5 hours ahead all year.
export const momentInPakistan = (day, time) => new Date(`${day}T${time}:00+05:00`);

const DAY_MS = 24 * 60 * 60 * 1000;

// The search for documents that were created on these days or between them. Each may be null.
export function createdBetween(from, to) {
  if (!from && !to) return {};
  return {
    createdAt: {
      ...(from && { $gte: momentInPakistan(from, '00:00') }),
      // The whole last day belongs to it.
      ...(to && { $lt: new Date(momentInPakistan(to, '00:00').getTime() + DAY_MS) }),
    },
  };
}
