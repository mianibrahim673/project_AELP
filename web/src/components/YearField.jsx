import { FIRST_YEAR } from '../lib/format.js';
import Field from './Field.jsx';

// A year that is not in the future.
export default function YearField({ min = FIRST_YEAR, ...props }) {
  return <Field type="number" min={min} max={new Date().getFullYear()} step="1" required {...props} />;
}
