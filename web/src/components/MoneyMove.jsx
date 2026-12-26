import { rupees } from '../lib/format.js';

// "+ Rs 5,000" for money that came in, "- Rs 4,500" for money that went out.
export default function MoneyMove({ amount }) {
  return (
    <strong className={`money-move${amount > 0 ? ' money-in' : ''}`}>
      {amount > 0 ? '+' : '-'} {rupees(Math.abs(amount))}
    </strong>
  );
}
