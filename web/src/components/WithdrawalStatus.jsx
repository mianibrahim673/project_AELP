import Badge from './Badge.jsx';

export default function WithdrawalStatus({ status }) {
  return status === 'pending' ? <Badge tone="gold">Pending</Badge> : <Badge tone="green">Completed</Badge>;
}
