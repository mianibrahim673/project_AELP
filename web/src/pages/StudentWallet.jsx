import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Button from '../components/Button.jsx';
import Card from '../components/Card.jsx';
import LoadState from '../components/LoadState.jsx';
import MoneyMove from '../components/MoneyMove.jsx';
import RefundStatus from '../components/RefundStatus.jsx';
import TransactionTitle from '../components/TransactionTitle.jsx';
import { TRANSACTION_LABELS } from '../config/wallet.js';
import { api, errorMessage } from '../lib/api.js';
import { momentText, rupees } from '../lib/format.js';

export default function StudentWallet() {
  // After adding money, that page sends its result here.
  const { state } = useLocation();
  // { balance, recent, refunds }, or null until loaded.
  const [wallet, setWallet] = useState(null);
  const [message, setMessage] = useState('');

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

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Wallet</h1>
          <p className="muted">Demo money only. No real money is used on this website.</p>
        </div>
        <Button to="/student/wallet/add">Add money</Button>
      </div>
      <p className="form-success" role="status">
        {state?.notice}
      </p>
      {!wallet && <LoadState message={message} onRetry={load} />}
      {wallet && (
        <div className="stack">
          <section className="card balance-card">
            <h2 className="muted small">Available</h2>
            <p>{rupees(wallet.balance)}</p>
          </section>
          <Card title="Recent transactions">
            {wallet.recent.length === 0 ? (
              <p className="muted">Nothing yet. Add demo money to start.</p>
            ) : (
              <>
                <ul className="status-list">
                  {wallet.recent.map(({ id, type, title, amount, course, createdAt }) => (
                    <li key={id}>
                      <div className="resource-name">
                        <strong>
                          <TransactionTitle title={title} course={course} />
                        </strong>
                        <span className="muted small table-note">
                          {TRANSACTION_LABELS[type]}, {momentText(createdAt)}
                        </span>
                      </div>
                      <MoneyMove amount={amount} />
                    </li>
                  ))}
                </ul>
                <Button variant="secondary" className="list-button" to="/student/wallet/transactions">
                  See all transactions
                </Button>
              </>
            )}
          </Card>
          {wallet.refunds.length > 0 && (
            <Card title="Refund requests">
              <ul className="status-list">
                {wallet.refunds.map(({ id, course, courseTitle, price, status, askedAt }) => (
                  <li key={id}>
                    <div className="resource-name">
                      <strong>
                        <Link to={`/student/courses/${course}/refund`} className="text-link">
                          {courseTitle}
                        </Link>
                      </strong>
                      <span className="muted small table-note">
                        {rupees(price)}, asked {momentText(askedAt)}
                      </span>
                    </div>
                    <RefundStatus status={status} />
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      )}
    </>
  );
}
