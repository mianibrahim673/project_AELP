// "Rs 2,000"
export const rupees = (amount) => `Rs ${amount.toLocaleString('en-US')}`;

// The earliest year that forms accept. The server has the same limit.
export const FIRST_YEAR = 1950;

// "2019 to present" or "2015 to 2018"
export const yearsText = ({ startYear, endYear }) => `${startYear} to ${endYear ?? 'present'}`;
