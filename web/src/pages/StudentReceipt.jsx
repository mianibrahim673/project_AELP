import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import Button from '../components/Button.jsx';
import Card from '../components/Card.jsx';
import LoadState from '../components/LoadState.jsx';
import { api, errorMessage } from '../lib/api.js';
import { momentText, rupees } from '../lib/format.js';

export default function StudentReceipt() {
  const { id } = useParams();
  // null until loaded.
  const [receipt, setReceipt] = useState(null);
  const [message, setMessage] = useState('');

  const load = useCallback(async () => {
    setReceipt(null);
    setMessage('');
    try {
      setReceipt((await api(`/student/courses/${id}/receipt`)).receipt);
    } catch (error) {
      setMessage(errorMessage(error));
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const lines = receipt && [
    ['Date', momentText(receipt.paidAt)],
    ['Paid by', receipt.paidBy],
    ['Paid to', receipt.paidTo],
    ['For', receipt.courseTitle],
    ['Method', 'SkillLoop demo wallet'],
    ['Total paid', rupees(receipt.price)],
    ...(receipt.refundedAt ? [['Refunded', momentText(receipt.refundedAt)]] : []),
  ];
  return (
    <>
      <h1>Receipt</h1>
      <p className="muted">Demo payment. No real money was charged.</p>
      {!receipt && <LoadState message={message} onRetry={load} />}
      {receipt && (
        <Card title={receipt.refundedAt ? 'Payment refunded' : 'Payment successful'} className="receipt">
          <p className="course-price">{rupees(receipt.price)}</p>
          <p className="muted small">Receipt number {receipt.id}</p>
          <dl className="fee-lines">
            {lines.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          <div className="header-actions">
            {!receipt.refundedAt && <Button to={`/student/learning/${id}`}>Start learning</Button>}
            <Button variant="secondary" to="/student/wallet">
              Go to wallet
            </Button>
            <Button variant="text" to={`/student/courses/${id}/refund`}>
              {receipt.refundedAt ? 'See the refund' : 'Refund'}
            </Button>
          </div>
        </Card>
      )}
    </>
  );
}
