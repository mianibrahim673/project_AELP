import { Link } from 'react-router-dom';
import { STAFF_AREAS, areaPath } from '../config/staff.js';
import { useStaff } from '../context/StaffContext.jsx';
import { useLoad } from '../lib/useLoad.js';

const NOTHING = [];
// Where work can wait. count reads it from the answer of the server.
const WAITING = {
  reviews: { paths: ['/admin/reviews'], count: ({ reviews }) => reviews.length },
  refunds: { paths: ['/admin/refunds'], count: ({ waiting }) => waiting.length },
};

function AreaCard({ area: { value, label, summary, Icon } }) {
  const work = WAITING[value];
  // Without the number the card still works, so an error is not shown here.
  const { data } = useLoad(work?.paths ?? NOTHING);
  const count = work && data ? work.count(data[0]) : null;
  return (
    <li className="card area-card">
      <span className="icon-tile icon-tile-blue">
        <Icon size={20} aria-hidden="true" />
      </span>
      <div>
        <h2>
          <Link to={areaPath(value)}>{label}</Link>
        </h2>
        <p className="muted">{summary}</p>
        {count !== null && (
          <p className={count > 0 ? 'area-waiting' : 'muted small'}>{count > 0 ? `${count} waiting` : 'Nothing is waiting'}</p>
        )}
      </div>
    </li>
  );
}

export default function AdminHome() {
  const { staff } = useStaff();
  return (
    <>
      <h1>Welcome, {staff.fullName}</h1>
      <p className="muted">Choose what you want to work on.</p>
      <ul className="area-grid">
        {STAFF_AREAS.filter(({ value }) => staff.areas.includes(value)).map((area) => (
          <AreaCard key={area.value} area={area} />
        ))}
      </ul>
    </>
  );
}
