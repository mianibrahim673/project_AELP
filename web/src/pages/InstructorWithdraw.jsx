import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Button from '../components/Button.jsx';
import Card from '../components/Card.jsx';
import Field from '../components/Field.jsx';
import LoadState from '../components/LoadState.jsx';
import Select from '../components/Select.jsx';
import WithdrawalStatus from '../components/WithdrawalStatus.jsx';
import { WITHDRAWAL_LABELS } from '../config/wallet.js';
import { api, errorMessage } from '../lib/api.js';
import { momentText, rupees } from '../lib/format.js';
import { newRequestId } from '../lib/requestId.js';

const PAGE = '/instructor/earnings/withdrawals';
const METHODS = Object.entries(WITHDRAWAL_LABELS).map(([value, label]) => ({ value, label }));
const EMPTY = { amount: '', method: 'bank', lastDigits: '' };
const REFRESH_MS = 20 * 1000;

function Track({ withdrawals }) {
  return (
    <Card title="Track withdrawals">
      {withdrawals.length === 0 && <p className="muted">Your withdrawals appear here.</p>}
      <ul className="status-list">
        {withdrawals.map(({ id, amount, method, lastDigits, createdAt, status }) => (
          <li key={id}>
            <div className="resource-name">
              <strong>{rupees(amount)}</strong>
              <span className="muted small table-note">
                {WITHDRAWAL_LABELS[method]} ending {lastDigits}
              </span>
              <span className="muted small table-note">{momentText(createdAt)}</span>
            </div>
            <WithdrawalStatus status={status} />
          </li>
        ))}
      </ul>
      {withdrawals.length > 0 && (
        <Button variant="secondary" className="list-button" to="/instructor/earnings/history">
          See all
        </Button>
      )}
    </Card>
  );
}

export default function InstructorWithdraw() {
  // { available, withdrawals, rules }, or null until loaded.
  const [data, setData] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  // Stays the same when the user tries again after an error, so the money is taken only once.
  const requestId = useRef(newRequestId());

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

  // A pending withdrawal becomes completed while the page is open.
  const isWaiting = Boolean(data?.withdrawals.some(({ status }) => status === 'pending'));
  useEffect(() => {
    if (!isWaiting) return undefined;
    const timer = setInterval(() => {
      api(PAGE)
        .then(setData)
        .catch(() => {});
    }, REFRESH_MS);
    return () => clearInterval(timer);
  }, [isWaiting]);

  function change(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
    // Another form is another request.
    requestId.current = newRequestId();
  }

  async function submit(event) {
    event.preventDefault();
    setErrors({});
    setMessage('');
    setNotice('');
    setBusy(true);
    try {
      const body = { ...form, amount: Number(form.amount), requestId: requestId.current };
      setData(await api(PAGE, { method: 'POST', body }));
      setNotice(`Your withdrawal of ${rupees(body.amount)} is requested`);
      setForm((current) => ({ ...current, amount: '' }));
      requestId.current = newRequestId();
    } catch (error) {
      if (error.fields) setErrors(error.fields);
      else {
        // Show the new balance next to the message.
        if (error.code === 'LOW_BALANCE') await load();
        setMessage(errorMessage(error));
      }
    } finally {
      setBusy(false);
    }
  }

  const amount = Number(form.amount) || 0;
  const field = (name) => ({ name, value: form[name], error: errors[name], onChange: change });
  const canWithdraw = data && data.available >= data.rules.minAmount;

  return (
    <>
      <p>
        <Link to="/instructor/earnings" className="text-link">
          Back to earnings
        </Link>
      </p>
      <h1>Withdraw money</h1>
      <p className="muted">Demo only. Withdrawals are simulated, and no real money is sent.</p>
      <p className="form-success" role="status">
        {notice}
      </p>
      {!data && <LoadState message={message} onRetry={load} />}
      {data && (
        <div className="side-layout">
          <Card title="Withdrawal details">
            <p>
              Available balance: <strong>{rupees(data.available)}</strong>
            </p>
            {data.available < 0 && (
              <p>A sale was refunded after you withdrew its money. New sales cover this first.</p>
            )}
            {!canWithdraw && <p className="muted">You can withdraw from {rupees(data.rules.minAmount)}.</p>}
            <form onSubmit={submit}>
              <fieldset className="plain-fieldset" disabled={!canWithdraw || busy}>
                <Field
                  label="Amount in rupees"
                  type="number"
                  required
                  min={data.rules.minAmount}
                  max={Math.max(data.available, data.rules.minAmount)}
                  step={1}
                  hint={`Minimum withdrawal is ${rupees(data.rules.minAmount)}.`}
                  {...field('amount')}
                />
                <Select label="Send to" options={METHODS} {...field('method')} />
                <Field
                  label="Last 4 digits of the account"
                  required
                  inputMode="numeric"
                  autoComplete="off"
                  maxLength={4}
                  pattern="[0-9]{4}"
                  title="4 digits"
                  hint="Never enter a full account number here."
                  {...field('lastDigits')}
                />
                {message && (
                  <p className="form-error" role="alert">
                    {message}
                  </p>
                )}
                <Button type="submit">{busy ? 'Please wait...' : 'Request withdrawal'}</Button>
              </fieldset>
            </form>
          </Card>
          <div className="stack">
            <Card title="Summary">
              <dl className="fee-lines">
                <div>
                  <dt>You will receive</dt>
                  <dd className="fee-receive">{rupees(amount)}</dd>
                </div>
                <div>
                  <dt>Left in your balance</dt>
                  <dd>{amount <= data.available ? rupees(data.available - amount) : '-'}</dd>
                </div>
              </dl>
              <p className="muted small">
                There is no fee. In this demo, a withdrawal is completed after about {data.rules.minutes} minutes.
              </p>
            </Card>
            <Track withdrawals={data.withdrawals} />
          </div>
        </div>
      )}
    </>
  );
}
