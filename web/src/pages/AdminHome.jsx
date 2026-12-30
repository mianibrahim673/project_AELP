import { Link } from 'react-router-dom';
import Card from '../components/Card.jsx';
import { STAFF_AREAS, areaPath } from '../config/staff.js';
import { useStaff } from '../context/StaffContext.jsx';

export default function AdminHome() {
  const { staff } = useStaff();
  return (
    <>
      <h1>Welcome, {staff.fullName}</h1>
      <p className="muted">You are logged in as {staff.email}.</p>
      <Card title="Your work">
        <ul className="status-list">
          {STAFF_AREAS.filter(({ value }) => staff.areas.includes(value)).map(({ value, label, summary }) => (
            <li key={value}>
              <div className="resource-name">
                <Link to={areaPath(value)} className="text-link">
                  {label}
                </Link>
                <span className="muted small table-note">{summary}</span>
              </div>
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}
