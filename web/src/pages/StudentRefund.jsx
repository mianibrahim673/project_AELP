import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Button from '../components/Button.jsx';
import Card from '../components/Card.jsx';
import LoadState from '../components/LoadState.jsx';
import RefundStatus from '../components/RefundStatus.jsx';
import RuleList from '../components/RuleList.jsx';
import Select from '../components/Select.jsx';
import TextArea from '../components/TextArea.jsx';
import { REFUND_REASONS } from '../config/wallet.js';
import { api, errorMessage } from '../lib/api.js';
import { momentText, rupees } from '../lib/format.js';

const REASONS = Object.entries(REFUND_REASONS).map(([value, label]) => ({ value, label }));

const toRules = ({ payment, lessons, checks, rules }) => [
  {
    title: `Within ${rules.withinDays} days`,
    text: `You bought it on ${momentText(payment.paidAt)}`,
    isOk: checks.isInTime,
  },
  {
    title: `Less than ${rules.belowPercent}% of the lessons done`,
    text: `You have done ${lessons.done} of ${lessons.total}`,
    isOk: checks.isFewLessons,
  },
  {
    title: 'First refund for this course',
    text: checks.isFirst ? 'You have not asked before' : 'You have asked for this course before',
    isOk: checks.isFirst,
  },
];

function Request({ refund }) {
  const { price, reason, details, status, answer, askedAt, decidedAt } = refund;
  const lines = [
    ['Paid', rupees(price)],
    ['Reason', REFUND_REASONS[reason]],
    ['Asked', momentText(askedAt)],
    ...(decidedAt ? [['Decided', momentText(decidedAt)]] : []),
  ];
  return (
    <Card title="Your request">
      <RefundStatus status={status} />
      <dl className="fee-lines">
        {lines.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      {details && <p className="bio">{details}</p>}
      {status === 'pending' && <p className="muted">An admin checks your request. You can keep learning until then.</p>}
      {status === 'approved' && <p>{rupees(price)} are back in your wallet, and the course is closed for you.</p>}
      {status === 'refused' && (
        <>
          <h3>Why it was refused</h3>
          <p className="bio">{answer}</p>
        </>
      )}
    </Card>
  );
}

// A student asks for the money of one course, and later sees the answer here.
export default function StudentRefund() {
  const { id } = useParams();
  const path = `/student/courses/${id}/refund`;
  // { payment, refund, lessons, checks, rules }, or null until loaded.
  const [data, setData] = useState(null);
  const [form, setForm] = useState({ reason: '', details: '' });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setData(null);
    setMessage('');
    try {
      setData(await api(path));
    } catch (error) {
      setMessage(errorMessage(error));
    }
  }, [path]);

  useEffect(() => {
    load();
  }, [load]);

  async function send(event) {
    event.preventDefault();
    setErrors({});
    setMessage('');
    setBusy(true);
    try {
      setData(await api(path, { method: 'POST', body: form }));
    } catch (error) {
      setErrors(error.fields ?? {});
      setMessage(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  const field = (name) => ({
    name,
    value: form[name],
    error: errors[name],
    onChange: ({ target }) => setForm((current) => ({ ...current, [name]: target.value })),
  });

  const canAsk = data && !data.refund && Object.values(data.checks).every(Boolean);
  return (
    <>
      <p>
        <Link to="/student/wallet" className="text-link">
          Back to wallet
        </Link>
      </p>
      <h1>Request a refund</h1>
      <p className="muted">{data && `${(data.refund ?? data.payment).courseTitle}. `}Demo money only.</p>
      {!data && <LoadState message={message} onRetry={load} />}
      {data?.refund && <Request refund={data.refund} />}
      {data && !data.refund && (
        <div className="side-layout">
          <Card title={canAsk ? 'Tell us why' : 'No refund for this payment'}>
            {canAsk ? (
              <form onSubmit={send}>
                <Select label="Reason" placeholder="Choose a reason" required options={REASONS} {...field('reason')} />
                <TextArea
                  label="Details (optional)"
                  minLength={3}
                  maxLength={1000}
                  hint="Tell the admin what happened, for example which lesson does not play."
                  {...field('details')}
                />
                {message && (
                  <p className="form-error" role="alert">
                    {message}
                  </p>
                )}
                <Button type="submit" disabled={busy}>
                  {busy ? 'Please wait...' : 'Send request'}
                </Button>
              </form>
            ) : (
              <p>A refund is possible only when all the refund rules are kept.</p>
            )}
          </Card>
          <Card title="Refund rules">
            <RuleList rules={toRules(data)} />
            <dl className="fee-lines">
              <div>
                <dt>Back to wallet</dt>
                <dd>{rupees(data.payment.price)}</dd>
              </div>
            </dl>
            <p className="muted small">
              An admin decides. After a refund, the course closes and your progress in it is deleted.
            </p>
          </Card>
        </div>
      )}
    </>
  );
}
