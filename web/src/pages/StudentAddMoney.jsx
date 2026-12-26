import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Button from '../components/Button.jsx';
import Card from '../components/Card.jsx';
import Field from '../components/Field.jsx';
import LoadState from '../components/LoadState.jsx';
import { api, errorMessage } from '../lib/api.js';
import { rupees } from '../lib/format.js';
import { newRequestId } from '../lib/requestId.js';

const AMOUNTS = [1000, 2500, 5000, 10000];

export default function StudentAddMoney() {
  const navigate = useNavigate();
  // A checkout without enough money sends its address, to continue there.
  const back = useLocation().state?.returnTo ?? '/student/wallet';
  // { balance, rules }, or null until loaded.
  const [wallet, setWallet] = useState(null);
  const [amount, setAmount] = useState('');
  const [problem, setProblem] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  // Stays the same when the user tries again after an error, so the money is added only once.
  const requestId = useRef(newRequestId());

  const load = useCallback(async () => {
    setMessage('');
    try {
      setWallet(await api('/student/wallet'));
    } catch (error) {
      setMessage(errorMessage(error));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function choose(value) {
    setAmount(String(value));
    setProblem('');
    // Another amount is another request.
    requestId.current = newRequestId();
  }

  async function add(event) {
    event.preventDefault();
    setProblem('');
    setMessage('');
    setBusy(true);
    try {
      const body = { amount: Number(amount), requestId: requestId.current };
      await api('/student/wallet/deposits', { method: 'POST', body });
      // replace: the Back button must not return to the form that was sent.
      navigate(back, { replace: true, state: { notice: `${rupees(body.amount)} demo money is added` } });
    } catch (error) {
      if (error.fields?.amount) setProblem(error.fields.amount);
      else setMessage(errorMessage(error));
      setBusy(false);
    }
  }

  const value = Number(amount) || 0;

  return (
    <>
      <h1>Add money</h1>
      <p className="muted">Demo payment. No real money is charged, and no card is needed.</p>
      {!wallet && <LoadState message={message} onRetry={load} />}
      {wallet && (
        <div className="side-layout">
          <Card title="Amount">
            <form onSubmit={add}>
              <Field
                label="Amount in rupees"
                name="amount"
                type="number"
                required
                min={wallet.rules.minDeposit}
                max={wallet.rules.maxDeposit}
                step={1}
                hint={`From ${rupees(wallet.rules.minDeposit)} to ${rupees(wallet.rules.maxDeposit)} at a time. Your wallet can hold up to ${rupees(wallet.rules.maxBalance)}.`}
                value={amount}
                error={problem}
                onChange={(event) => choose(event.target.value)}
              />
              <div className="chips" role="group" aria-label="Quick amounts">
                {AMOUNTS.map((one) => (
                  <button key={one} type="button" className="chip" aria-pressed={one === value} onClick={() => choose(one)}>
                    {rupees(one)}
                  </button>
                ))}
              </div>
              {message && (
                <p className="form-error" role="alert">
                  {message}
                </p>
              )}
              <div className="header-actions">
                <Button type="submit" disabled={busy}>
                  {busy ? 'Please wait...' : 'Add demo money'}
                </Button>
                <Button variant="secondary" to={back}>
                  Cancel
                </Button>
              </div>
            </form>
          </Card>
          <Card title="Summary">
            <dl className="fee-lines">
              <div>
                <dt>In your wallet now</dt>
                <dd>{rupees(wallet.balance)}</dd>
              </div>
              <div>
                <dt>Demo money</dt>
                <dd>{rupees(value)}</dd>
              </div>
              <div>
                <dt>After that</dt>
                <dd className="fee-receive">{rupees(wallet.balance + value)}</dd>
              </div>
            </dl>
          </Card>
        </div>
      )}
    </>
  );
}
