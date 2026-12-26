import { useEffect, useState } from 'react';
import { api, errorMessage } from '../lib/api.js';
import { today } from '../lib/format.js';
import Button from './Button.jsx';
import Card from './Card.jsx';
import Field from './Field.jsx';
import LoadState from './LoadState.jsx';
import Select from './Select.jsx';

const NO_FILTERS = { from: '', to: '', type: '' };

// A table of money that came in or went out, with filters for the days and the type.
// path: where the server has the list. types: { value: label } for the filter.
// heads: the titles of the columns. children: a function that gets one transaction and returns its cells.
// empty: the text before there is any transaction.
export default function MoneyHistory({ path, types, heads, empty, children }) {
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
    api(`${path}?${new URLSearchParams({ ...wanted.filters, page })}`, { signal })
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
  }, [path, wanted]);

  const change = (event) =>
    setWanted({ filters: { ...filters, [event.target.name]: event.target.value }, page: 1 });
  const isFiltered = Object.values(filters).some(Boolean);
  const options = Object.entries(types).map(([value, label]) => ({ value, label }));

  return (
    <>
      <div className="filter-row">
        <Field label="From" name="from" type="date" max={filters.to || today()} value={filters.from} onChange={change} />
        <Field label="To" name="to" type="date" min={filters.from} max={today()} value={filters.to} onChange={change} />
        <Select label="Type" name="type" placeholder="All types" options={options} value={filters.type} onChange={change} />
      </div>
      {isFiltered && (
        <Button variant="text" onClick={() => setWanted({ filters: NO_FILTERS, page: 1 })}>
          Clear filters
        </Button>
      )}
      {!found && <LoadState message={message} onRetry={() => setWanted({ ...wanted })} />}
      {found?.transactions.length === 0 && (
        <Card title={isFiltered ? 'Nothing found' : 'No transactions yet'}>
          <p className="muted">{isFiltered ? 'Choose other dates or another type.' : empty}</p>
        </Card>
      )}
      {found?.transactions.length > 0 && (
        <div className="card table-card">
          <table className="table">
            <thead>
              <tr>
                {heads.map((head) => (
                  <th key={head} scope="col">
                    {head}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {found.transactions.map((transaction) => (
                <tr key={transaction.id}>{children(transaction)}</tr>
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
        <Button
          variant="secondary"
          className="list-button"
          disabled={busy}
          onClick={() => setWanted({ filters, page: found.page + 1 })}
        >
          Show more
        </Button>
      )}
    </>
  );
}
