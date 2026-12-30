import { useCallback, useEffect, useState } from 'react';
import Button from '../components/Button.jsx';
import Card from '../components/Card.jsx';
import LoadState from '../components/LoadState.jsx';
import { api, errorMessage } from '../lib/api.js';
import { momentText } from '../lib/format.js';

// Who did what, the newest first. Nothing here can be changed.
export default function AdminActivity() {
  const [page, setPage] = useState(1);
  // { entries, page, pages }, or null until loaded.
  const [data, setData] = useState(null);
  const [message, setMessage] = useState('');

  const load = useCallback(async () => {
    setMessage('');
    try {
      setData(await api(`/admin/activity?page=${page}`));
    } catch (error) {
      setData(null);
      setMessage(errorMessage(error));
    }
  }, [page]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Activity log</h1>
          <p className="muted">What staff did, the newest first. Nobody can change or delete this list.</p>
        </div>
      </div>
      {!data && <LoadState message={message} onRetry={load} />}
      {data?.entries.length === 0 && (
        <Card title="Nothing yet">
          <p className="muted">Decisions and changes by staff appear here.</p>
        </Card>
      )}
      {data?.entries.length > 0 && (
        <div className="card table-card">
          <table className="table">
            <thead>
              <tr>
                <th scope="col">When</th>
                <th scope="col">Who</th>
                <th scope="col">What</th>
                <th scope="col">About</th>
              </tr>
            </thead>
            <tbody>
              {data.entries.map(({ id, createdAt, staffName, action, target, details }) => (
                <tr key={id}>
                  <td>{momentText(createdAt)}</td>
                  <td>{staffName}</td>
                  <td>{action}</td>
                  <td>
                    <strong>{target}</strong>
                    {details && <span className="muted small table-note">{details}</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {data?.pages > 1 && (
        <div className="header-actions portfolio-title">
          <Button variant="secondary" disabled={data.page <= 1} onClick={() => setPage(data.page - 1)}>
            Newer
          </Button>
          <span className="muted">
            Page {data.page} of {data.pages}
          </span>
          <Button variant="secondary" disabled={data.page >= data.pages} onClick={() => setPage(data.page + 1)}>
            Older
          </Button>
        </div>
      )}
    </>
  );
}
