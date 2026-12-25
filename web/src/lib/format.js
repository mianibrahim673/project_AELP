// "Rs 2,000"
export const rupees = (amount) => `Rs ${amount.toLocaleString('en-US')}`;

// The price of a course. null: not chosen yet. 0: free.
export function priceText(price) {
  if (price === null) return 'Not set';
  return price === 0 ? 'Free' : rupees(price);
}

// The day in Pakistan now, such as "2026-12-31". The form of a date field. The server checks it too.
export const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Karachi' });

// The earliest year that forms accept. The server has the same limit.
export const FIRST_YEAR = 1950;

// "2019 to present" or "2015 to 2018"
export const yearsText = ({ startYear, endYear }) => `${startYear} to ${endYear ?? 'present'}`;
