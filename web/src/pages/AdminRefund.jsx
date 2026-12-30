import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Button from '../components/Button.jsx';
import Card from '../components/Card.jsx';
import LoadState from '../components/LoadState.jsx';
import RefundStatus from '../components/RefundStatus.jsx';
import RuleList from '../components/RuleList.jsx';
import TextArea from '../components/TextArea.jsx';
import { REFUND_REASONS } from '../config/wallet.js';
import { api, errorMessage } from '../lib/api.js';
import { momentText, rupees } from '../lib/format.js';

const PAGE = '/admin/refunds';
const lessonsText = ({ done, total }) => `${done} of ${total}`;

function Lines({ lines }) {
  return (
    <dl className="fee-lines">
      {lines.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

// One request. An admin gives the money back or refuses.
export default function AdminRefund() {
  const { id } = useParams();
  const navigate = useNavigate();
  // { refund, rules }, or null until loaded.
  const [data, setData] = useState(null);
  const [message, setMessage] = useState('');
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setMessage('');
    setData(null);
    try {
      setData(await api(`${PAGE}/${id}`));
    } catch (error) {
      setMessage(errorMessage(error));
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  async function decide(action, body, notice) {
    setErrors({});
    setMessage('');
    setBusy(true);
    try {
      await api(`${PAGE}/${id}/${action}`, { method: 'POST', body });
      navigate(PAGE, { state: { notice } });
    } catch (error) {
      setErrors(error.fields ?? {});
      setMessage(errorMessage(error));
      setBusy(false);
    }
  }

  const back = (
    <p>
      <Link to={PAGE} className="text-link">
        Back to refund requests
      </Link>
    </p>
  );
  if (!data) {
    return (
      <>
        {back}
        <h1>Refund request</h1>
        <LoadState message={message} onRetry={load} />
      </>
    );
  }

  const { refund, rules } = data;
  const { student, courseTitle, price, status, lessonsThen, lessonsNow } = refund;
  const isPending = status === 'pending';
  return (
    <>
      {back}
      <div className="page-header">
        <div>
          <h1>Refund request</h1>
          <p className="muted">
            {student}, {courseTitle}
          </p>
        </div>
        <RefundStatus status={status} />
      </div>
      {message && (
        <p className="form-error" role="alert">
          {message}
        </p>
      )}
      <div className="side-layout">
        <div className="stack">
          <Card title="Request">
            <h3>{REFUND_REASONS[refund.reason]}</h3>
            <p className="bio">{refund.details || 'The student wrote no details.'}</p>
            <Lines
              lines={[
                ['Instructor', refund.instructor],
                ['Bought', momentText(refund.paidAt)],
                ['Asked', momentText(refund.askedAt)],
                ['Lessons done when they asked', lessonsText(lessonsThen)],
              ]}
            />
          </Card>
          {isPending && (
            <Card title="Refund rules">
              <RuleList
                rules={[
                  {
                    title: `Within ${rules.withinDays} days`,
                    text: 'Checked when the student asked',
                    isOk: true,
                  },
                  {
                    title: `Less than ${rules.belowPercent}% of the lessons done`,
                    text: `Now ${lessonsText(lessonsNow)}. The student can go on learning while the request waits.`,
                    isOk: lessonsNow.isFew,
                  },
                ]}
              />
            </Card>
          )}
        </div>
        <Card title={isPending ? 'Decision' : 'Decided'}>
          <Lines
            lines={[
              ['From instructor', rupees(refund.fromInstructor)],
              ['From platform fee', rupees(refund.fromFee)],
              ['Refund to wallet', rupees(price)],
            ]}
          />
          {!isPending && (
            <>
              <p className="muted small">
                {refund.decidedBy ?? 'Deleted account'}, {momentText(refund.decidedAt)}
              </p>
              {refund.answer && <p className="bio">{refund.answer}</p>}
            </>
          )}
          {isPending && refund.isOwn && <p>This is about your own money, so someone else must decide.</p>}
          {isPending && !refund.isOwn && (
            <>
              <p className="muted small">After a refund, the course closes for the student. You cannot undo this.</p>
              <Button
                className="button-block"
                disabled={busy}
                onClick={() => decide('approve', {}, `${student} got ${rupees(price)} back`)}
              >
                {busy ? 'Please wait...' : `Refund ${rupees(price)}`}
              </Button>
              <form
                className="portfolio-title"
                onSubmit={(event) => {
                  event.preventDefault();
                  decide('refuse', { reason }, `The request of ${student} is refused`);
                }}
              >
                <TextArea
                  label="Why do you refuse?"
                  name="reason"
                  rows={4}
                  required
                  minLength={10}
                  maxLength={1000}
                  hint="The student reads this."
                  value={reason}
                  error={errors.reason}
                  onChange={(event) => setReason(event.target.value)}
                />
                <Button type="submit" variant="secondary" disabled={busy}>
                  Refuse
                </Button>
              </form>
            </>
          )}
        </Card>
      </div>
    </>
  );
}
