import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Button from '../components/Button.jsx';
import Card from '../components/Card.jsx';
import LoadState from '../components/LoadState.jsx';
import MonthChart from '../components/MonthChart.jsx';
import { api, errorMessage } from '../lib/api.js';
import { rupees } from '../lib/format.js';

function Balance({ label, children }) {
  return (
    <section className="card balance-card">
      <h2 className="muted small">{label}</h2>
      <p>{children}</p>
    </section>
  );
}

function CourseTable({ courses, feePercent }) {
  return (
    <div className="card table-card">
      <table className="table">
        <thead>
          <tr>
            <th scope="col">Course</th>
            <th scope="col">Sales</th>
            <th scope="col">Students paid</th>
            <th scope="col">Platform fee (example {feePercent}%)</th>
            <th scope="col">You earned</th>
          </tr>
        </thead>
        <tbody>
          {courses.map(({ id, title, sales, paid, fee, earned }) => (
            <tr key={id}>
              <td>
                <Link to={`/instructor/courses/${id}`} className="text-link">
                  {title}
                </Link>
              </td>
              <td>{sales}</td>
              <td className="money-move">{rupees(paid)}</td>
              <td className="money-move">{rupees(fee)}</td>
              <td className="money-move">
                <strong>{rupees(earned)}</strong>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function InstructorEarnings() {
  // null until loaded.
  const [earnings, setEarnings] = useState(null);
  const [message, setMessage] = useState('');

  const load = useCallback(async () => {
    setMessage('');
    try {
      setEarnings(await api('/instructor/earnings'));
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
          <h1>Earnings</h1>
          <p className="muted">Demo money only. Students pay from a demo wallet, and withdrawals are simulated.</p>
        </div>
        <div className="header-actions">
          <Button to="/instructor/earnings/withdraw">Withdraw</Button>
          <Button variant="secondary" to="/instructor/earnings/history">
            Payment history
          </Button>
        </div>
      </div>
      {!earnings && <LoadState message={message} onRetry={load} />}
      {earnings && (
        <div className="stack">
          <div className="balance-row">
            <Balance label="Available">{rupees(earnings.available)}</Balance>
            <Balance label="Pending withdrawals">{rupees(earnings.pending)}</Balance>
            <Balance label="This month">{rupees(earnings.months.at(-1).earned)}</Balance>
            <Balance label="Total earned">{rupees(earnings.total)}</Balance>
          </div>
          {earnings.available < 0 && (
            <p>
              Your balance is below zero, because a sale was refunded after you withdrew its money. New sales cover it
              first. Then you can withdraw again.
            </p>
          )}
          {earnings.sales === 0 ? (
            <Card title="No sales yet">
              <p className="muted">You see your earnings here after a student buys one of your paid courses.</p>
            </Card>
          ) : (
            <>
              <Card title="Monthly earnings">
                <MonthChart months={earnings.months} />
              </Card>
              <CourseTable courses={earnings.courses} feePercent={earnings.feePercent} />
            </>
          )}
        </div>
      )}
    </>
  );
}
