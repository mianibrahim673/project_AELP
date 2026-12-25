// "Rs 2,000"
export const rupees = (amount) => `Rs ${amount.toLocaleString('en-US')}`;

// "2019 to present" or "2015 to 2018"
export const yearsText = ({ startYear, endYear }) => `${startYear} to ${endYear ?? 'present'}`;
