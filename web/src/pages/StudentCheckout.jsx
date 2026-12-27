import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import Button from '../components/Button.jsx';
import Card from '../components/Card.jsx';
import LoadState from '../components/LoadState.jsx';
import { api, errorMessage } from '../lib/api.js';
import { rupees } from '../lib/format.js';

export default function StudentCheckout() {
  const { id } = useParams();
  const navigate = useNavigate();
  // { course, balance, refundRules, enrolled }, or null until loaded.
  const [data, setData] = useState(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const page = `/student/courses/${id}`;

  const load = useCallback(async () => {
    setData(null);
    setMessage('');
    try {
      const [{ course }, { balance, refundRules }, { enrolled }] = await Promise.all([
        api(`/courses/${id}`),
        api('/student/wallet'),
        api(`/student/courses/${id}/state`),
      ]);
      setData({ course, balance, refundRules, enrolled });
    } catch (error) {
      setMessage(errorMessage(error));
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  async function pay() {
    setMessage('');
    setBusy(true);
    try {
      const { paid } = await api(`/student/courses/${id}/buy`, { method: 'POST', body: { price: data.course.price } });
      // replace: the Back button must not return to a payment that is done.
      navigate(paid ? `${page}/receipt` : `/student/learning/${id}`, { replace: true });
    } catch (error) {
      // Show the new price or balance next to the message.
      if (['PRICE_CHANGED', 'LOW_BALANCE'].includes(error.code)) await load();
      setMessage(errorMessage(error));
      setBusy(false);
    }
  }

  // Bought in another tab, or a course that has become free.
  if (data?.enrolled) return <Navigate to={`/student/learning/${id}`} replace />;
  if (data?.course.price === 0) return <Navigate to={page} replace />;

  const missing = data ? data.course.price - data.balance : 0;
  return (
    <>
      <p>
        <Link to={page} className="text-link">
          Back to course
        </Link>
      </p>
      <h1>Checkout</h1>
      <p className="muted">Demo payment. No real money is charged.</p>
      {!data && <LoadState message={message} onRetry={load} />}
      {data && (
        <div className="side-layout">
          <Card title="Payment method">
            <dl className="fee-lines">
              <div>
                <dt>SkillLoop demo wallet</dt>
                <dd>{rupees(data.balance)}</dd>
              </div>
              {missing <= 0 && (
                <div>
                  <dt>Left after this payment</dt>
                  <dd>{rupees(-missing)}</dd>
                </div>
              )}
            </dl>
            {missing > 0 && (
              <>
                <p>You need {rupees(missing)} more for this course.</p>
                <Button to="/student/wallet/add" state={{ returnTo: `${page}/checkout` }}>
                  Add demo money
                </Button>
              </>
            )}
          </Card>
          <Card title="Order summary">
            <p className="resource-name">
              <strong>{data.course.title}</strong>
              <span className="muted small table-note">{data.course.instructor?.fullName ?? 'Deleted account'}</span>
            </p>
            <dl className="fee-lines">
              <div>
                <dt>Course price</dt>
                <dd>{rupees(data.course.price)}</dd>
              </div>
              <div>
                <dt>Total</dt>
                <dd>{rupees(data.course.price)}</dd>
              </div>
            </dl>
            {message && (
              <p className="form-error" role="alert">
                {message}
              </p>
            )}
            <Button className="button-block" disabled={busy || missing > 0} onClick={pay}>
              {busy ? 'Please wait...' : `Pay ${rupees(data.course.price)}`}
            </Button>
            <p className="muted small">
              You can ask for a refund within {data.refundRules.withinDays} days, while you have done less than{' '}
              {data.refundRules.belowPercent}% of the lessons. This is possible once for each course.
            </p>
          </Card>
        </div>
      )}
    </>
  );
}
