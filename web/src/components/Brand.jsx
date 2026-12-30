import { Link } from 'react-router-dom';
import { PRODUCT_NAME } from '../config/brand.js';

// The mark and the name, as a link to the home page. public/favicon.svg has the same mark.
export default function Brand() {
  return (
    <Link to="/" className="brand">
      <svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true">
        <rect className="brand-tile" width="32" height="32" rx="8" />
        <path className="brand-loop" d="M21 9h-7.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H11" />
        <circle className="brand-dot" cx="22.6" cy="9" r="2.6" />
      </svg>
      {PRODUCT_NAME}
    </Link>
  );
}
