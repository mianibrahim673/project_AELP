import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Badge from '../components/Badge.jsx';
import Card from '../components/Card.jsx';
import LoadState from '../components/LoadState.jsx';
import { api, errorMessage } from '../lib/api.js';
import { momentText } from '../lib/format.js';

const PAGE = '/admin/reviews';

export default function AdminReviews() {
  // After a decision, the page of the course sends its result here.
  const { state } = useLocation();
  // null until loaded.
  const [reviews, setReviews] = useState(null);
  const [message, setMessage] = useState('');

  const load = useCallback(async () => {
    setMessage('');
    try {
      setReviews((await api(PAGE)).reviews);
    } catch (error) {
      setMessage(errorMessage(error));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Course reviews</h1>
          <p className="muted">Check courses before students can find them. The one that waits longest is first.</p>
        </div>
      </div>
      <p className="form-success" role="status">
        {state?.notice}
      </p>
      {!reviews && <LoadState message={message} onRetry={load} />}
      {reviews?.length === 0 && (
        <Card title="Nothing is waiting">
          <p className="muted">A course appears here when its instructor submits it for review.</p>
        </Card>
      )}
      {reviews?.length > 0 && (
        <div className="card table-card">
          <table className="table">
            <thead>
              <tr>
                <th scope="col">Course</th>
                <th scope="col">Instructor</th>
                <th scope="col">To check</th>
                <th scope="col">Sent</th>
              </tr>
            </thead>
            <tbody>
              {reviews.map(({ id, title, instructor, kind, sentAt }) => (
                <tr key={id}>
                  <td>
                    <Link to={`${PAGE}/${id}`} className="text-link">
                      {title}
                    </Link>
                  </td>
                  <td>{instructor}</td>
                  <td>
                    <Badge tone={kind === 'course' ? 'gold' : 'blue'}>
                      {kind === 'course' ? 'New course' : 'Changed information'}
                    </Badge>
                  </td>
                  <td>{momentText(sentAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
