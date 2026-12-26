import { useEffect, useState } from 'react';
import Badge from '../components/Badge.jsx';
import Button from '../components/Button.jsx';
import Card from '../components/Card.jsx';
import Field from '../components/Field.jsx';
import LoadState from '../components/LoadState.jsx';
import MoneyMove from '../components/MoneyMove.jsx';
import Select from '../components/Select.jsx';
import TransactionTitle from '../components/TransactionTitle.jsx';
import { TRANSACTION_LABELS } from '../config/wallet.js';
import { api, errorMessage } from '../lib/api.js';
import { momentText, today } from '../lib/format.js';

const NO_FILTERS = { from: '', to: '', type: '' };
const TYPES = Object.entries(TRANSACTION_LABELS).map(([value, label]) => ({ value, label }));

export default function StudentTransactions() {
  // What to load. Another filter starts at page 1, and "Show more" adds the next page. Every change
  // is a new object, so "Try again" can also use it.
  const [wanted, setWanted] = useState({ filters: NO_FILTERS, page: 1 });
  // { transactions, hasMore, page }, or null until loaded.
  const [found, setFound] = useState(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(true);
  const { filters } = wanted;

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const { page } = wanted;
    setMessage('');
    setBusy(true);
    if (page === 1) setFound(null);
    api(`/student/wallet/transactions?${new URLSearchParams({ ...wanted.filters, page })}`, { signal })
      .then(({ transactions, hasMore }) => {
        if (signal.aborted) return;
        setFound((current) => {
          // A new transaction in the meantime moves the others to the next page.
          const known = page === 1 ? [] : current.transactions;
          const ids = new Set(known.map(({ id }) => id));
          return { transactions: [...known, ...transactions.filter(({ id }) => !ids.has(id))], hasMore, page };
        });
        setBusy(false);
      })
      .catch((error) => {
        if (signal.aborted) return;
        setMessage(errorMessage(error));
        setBusy(false);
      });
    return () => controller.abort();
  }, [wanted]);

  const change = (event) =>
    setWanted({ filters: { ...filters, [event.target.name]: event.target.value }, page: 1 });
  const isFiltered = Object.values(filters).some(Boolean);

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Transaction history</h1>
          <p className="muted">Everything that came into or went out of your demo wallet.</p>
        </div>
        <Button variant="secondary" to="/student/wallet">
          Back to wallet
        </Button>
      </div>
      <div className="filter-row">
        <Field label="From" name="from" type="date" max={filters.to || today()} value={filters.from} onChange={change} />
        <Field label="To" name="to" type="date" min={filters.from} max={today()} value={filters.to} onChange={change} />
        <Select label="Type" name="type" placeholder="All types" options={TYPES} value={filters.type} onChange={change} />
      </div>
      {isFiltered && (
        <Button variant="text" onClick={() => setWanted({ filters: NO_FILTERS, page: 1 })}>
          Clear filters
        </Button>
      )}
      {!found && <LoadState message={message} onRetry={() => setWanted({ ...wanted })} />}
      {found?.transactions.length === 0 && (
        <Card title={isFiltered ? 'Nothing found' : 'No transactions yet'}>
          <p className="muted">
            {isFiltered ? 'Choose other dates or another type.' : 'Add demo money to your wallet to start.'}
          </p>
        </Card>
      )}
      {found?.transactions.length > 0 && (
        <div className="card table-card">
          <table className="table">
            <thead>
              <tr>
                <th scope="col">Transaction</th>
                <th scope="col">Type</th>
                <th scope="col">Date</th>
                <th scope="col">Amount</th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              {found.transactions.map(({ id, type, title, amount, course, createdAt }) => (
                <tr key={id}>
                  <td>
                    <TransactionTitle title={title} course={course} />
                  </td>
                  <td>{TRANSACTION_LABELS[type]}</td>
                  <td>{momentText(createdAt)}</td>
                  <td>
                    <MoneyMove amount={amount} />
                  </td>
                  <td>
                    {/* The server only saves money that has moved, so nothing here is waiting. */}
                    <Badge tone="green">Completed</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {found && message && (
        <p className="form-error" role="alert">
          {message}
        </p>
      )}
      {found?.hasMore && (
        <Button variant="secondary" className="list-button" disabled={busy} onClick={() => setWanted({ filters, page: found.page + 1 })}>
          Show more
        </Button>
      )}
    </>
  );
}
