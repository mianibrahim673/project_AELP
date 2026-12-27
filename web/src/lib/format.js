// "Rs 2,000", or "- Rs 2,000" for less than 0
export const rupees = (amount) => `${amount < 0 ? '- ' : ''}Rs ${Math.abs(amount).toLocaleString('en-US')}`;

// The price of a course. null: not chosen yet. 0: free.
export function priceText(price) {
  if (price === null) return 'Not set';
  return price === 0 ? 'Free' : rupees(price);
}

// "340 KB" or "1.2 MB"
export const fileSize = (bytes) =>
  bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

// The length of a video: "45 sec", "8 min", "1 h" or "1 h 5 min"
export function durationText(seconds) {
  if (seconds < 60) return `${seconds} sec`;
  const minutes = Math.round(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return [hours && `${hours} h`, rest && `${rest} min`].filter(Boolean).join(' ');
}

// A place inside a video: "7:32" or "1:04:09"
export function clockText(seconds) {
  const two = (number) => String(number).padStart(2, '0');
  const [hours, minutes] = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60];
  return `${hours ? `${hours}:${two(minutes)}` : minutes}:${two(seconds % 60)}`;
}

// The day in Pakistan now, such as "2026-12-31". The form of a date field. The server checks it too.
export const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Karachi' });

// The earliest year that forms accept. The server has the same limit.
export const FIRST_YEAR = 1950;

// "2019 to present" or "2015 to 2018"
export const yearsText = ({ startYear, endYear }) => `${startYear} to ${endYear ?? 'present'}`;

// A moment from the server, shown on the clock of Pakistan for every user.
const inPakistan = (locale, options) => {
  const format = new Intl.DateTimeFormat(locale, { timeZone: 'Asia/Karachi', ...options });
  return (moment) => format.format(new Date(moment));
};
const dayName = inPakistan('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
// "6:00 PM"
export const clockTime = inPakistan('en-US', { hour: 'numeric', minute: '2-digit' });

// "6:00 PM" for a time such as "18:00"
export const timeText = (time) => clockTime(`2026-01-01T${time}:00+05:00`);

// "React from zero, group Evening" for the live class of an instructor. Without a group it is for everyone.
export const classCourse = ({ course, group }) =>
  `${course?.title ?? 'Deleted course'}${group ? `, group ${group.name}` : ''}`;

// "Sat, 26 Dec 2026, 6:00 PM"
export const momentText = (moment) => `${dayName(moment)}, ${clockTime(moment)}`;

// "Sat, 26 Dec 2026" for a day such as "2026-12-26"
export const dayText = (day) => dayName(`${day}T12:00:00+05:00`);

const shortMonth = inPakistan('en-GB', { month: 'short', year: 'numeric' });

// "Dec 2026" for a month such as "2026-12"
export const monthName = (month) => shortMonth(`${month}-01T12:00:00+05:00`);

// The same moment for the fields of a form: "2026-12-26" and "18:00".
export const pakistanDay = inPakistan('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit' });
export const pakistanTime = inPakistan('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
