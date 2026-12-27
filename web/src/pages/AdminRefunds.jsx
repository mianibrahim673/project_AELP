import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Card from '../components/Card.jsx';
import LoadState from '../components/LoadState.jsx';
import RefundStatus from '../components/RefundStatus.jsx';
import { api, errorMessage } from '../lib/api.js';
import { momentText, rupees } from '../lib/format.js';

const PAGE = '/admin/refunds';

function RefundTable({ refunds }) {
  return (
    <div className="card table-card">
      <table className="table">
        <thead>
          <tr>
            <th scope="col">Course</th>
            <th scope="col">Student</th>
            <th scope="col">Paid</th>
            <th scope="col">Asked</th>
            <th scope="col">Status</th>
          </tr>
        </thead>
        <tbody>
          {refunds.map(({ id, courseTitle, student, price, askedAt, status }) => (
            <tr key={id}>
              <td>
                <Link to={`${PAGE}/${id}`} className="text-link" aria-label={`${courseTitle}, request of ${student}`}>
                  {courseTitle}
                </Link>
              </td>
              <td>{student}</td>
              <td className="no-wrap">{rupees(price)}</td>
              <td>{momentText(askedAt)}</td>
              <td>
                <RefundStatus status={status} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function AdminRefunds() {
  // After a decision, the page of the request sends its result here.
  const { state } = useLocation();
  // { waiting, decided }, or null until loaded.
  const [data, setData] = useState(null);
  const [message, setMessage] = useState('');

  const load = useCallback(async () => {
    setMessage('');
    try {
      setData(await api(PAGE));
    } catch (error) {
      setMessage(errorMessage(error));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <>
      <h1>Refund requests</h1>
      <p className="muted">Demo money only. The request that waits longest is first.</p>
      <p className="form-success" role="status">
        {state?.notice}
      </p>
      {!data && <LoadState message={message} onRetry={load} />}
      {data && (
        <div className="stack">
          {data.waiting.length === 0 ? (
            <Card title="Nothing is waiting">
              <p className="muted">A request appears here when a student wants the money for a course back.</p>
            </Card>
          ) : (
            <RefundTable refunds={data.waiting} />
          )}
          {data.decided.length > 0 && (
            <>
              <h2>Last decisions</h2>
              <RefundTable refunds={data.decided} />
            </>
          )}
        </div>
      )}
    </>
  );
}
