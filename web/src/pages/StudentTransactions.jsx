import Badge from '../components/Badge.jsx';
import Button from '../components/Button.jsx';
import MoneyHistory from '../components/MoneyHistory.jsx';
import MoneyMove from '../components/MoneyMove.jsx';
import TransactionTitle from '../components/TransactionTitle.jsx';
import { TRANSACTION_LABELS } from '../config/wallet.js';
import { momentText } from '../lib/format.js';

export default function StudentTransactions() {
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
      <MoneyHistory
        path="/student/wallet/transactions"
        types={TRANSACTION_LABELS}
        heads={['Transaction', 'Type', 'Date', 'Amount', 'Status']}
        empty="Add demo money to your wallet to start."
      >
        {({ type, title, amount, course, createdAt }) => (
          <>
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
          </>
        )}
      </MoneyHistory>
    </>
  );
}
