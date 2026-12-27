import Button from '../components/Button.jsx';
import MoneyHistory from '../components/MoneyHistory.jsx';
import MoneyMove from '../components/MoneyMove.jsx';
import WithdrawalStatus from '../components/WithdrawalStatus.jsx';
import { RECORD_LABELS, WITHDRAWAL_LABELS } from '../config/wallet.js';
import { momentText, rupees } from '../lib/format.js';

export default function InstructorRecords() {
  return (
    <>
      <div className="page-header">
        <div>
          <h1>Payment history</h1>
          <p className="muted">Every course sale, refund and withdrawal. Demo money only.</p>
        </div>
        <Button variant="secondary" to="/instructor/earnings">
          Back to earnings
        </Button>
      </div>
      <MoneyHistory
        path="/instructor/earnings/records"
        types={RECORD_LABELS}
        heads={['Transaction', 'Type', 'Student paid', 'Platform fee', 'Amount', 'Status']}
        empty="A line appears here when a student buys one of your paid courses."
      >
        {({ type, title, method, lastDigits, createdAt, price, fee, amount, status }) => (
          <>
            <td>
              {type !== 'withdrawal' ? title : `${WITHDRAWAL_LABELS[method]} ending ${lastDigits}`}
              <span className="muted small table-note">{momentText(createdAt)}</span>
            </td>
            <td>{RECORD_LABELS[type]}</td>
            {/* A withdrawal has no price and no fee. */}
            <td className="money-move">{type !== 'withdrawal' ? rupees(price) : '-'}</td>
            <td className="money-move">{type !== 'withdrawal' ? rupees(fee) : '-'}</td>
            <td>
              <MoneyMove amount={amount} />
            </td>
            <td>
              <WithdrawalStatus status={status} />
            </td>
          </>
        )}
      </MoneyHistory>
    </>
  );
}
