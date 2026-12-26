import { Link } from 'react-router-dom';

// The payment of a course opens its receipt.
export default function TransactionTitle({ title, course }) {
  if (!course) return title;
  return (
    <Link to={`/student/courses/${course}/receipt`} className="text-link">
      {title}
    </Link>
  );
}
