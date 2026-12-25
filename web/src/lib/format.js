// "Rs 2,000"
export const rupees = (amount) => `Rs ${amount.toLocaleString('en-US')}`;

// The price of a course. null: not chosen yet. 0: free.
export function priceText(price) {
  if (price === null) return 'Not set';
  return price === 0 ? 'Free' : rupees(price);
}

// "340 KB" or "1.2 MB"
export const fileSize = (bytes) =>
  bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

// The length of a video: "45 sec", "8 min" or "1 h 5 min"
export function durationText(seconds) {
  if (seconds < 60) return `${seconds} sec`;
  const minutes = Math.round(seconds / 60);
  return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}

// The day in Pakistan now, such as "2026-12-31". The form of a date field. The server checks it too.
export const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Karachi' });

// The earliest year that forms accept. The server has the same limit.
export const FIRST_YEAR = 1950;

// "2019 to present" or "2015 to 2018"
export const yearsText = ({ startYear, endYear }) => `${startYear} to ${endYear ?? 'present'}`;
