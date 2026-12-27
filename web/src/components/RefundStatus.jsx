import Badge from './Badge.jsx';

const STATUSES = {
  pending: ['gold', 'Waiting'],
  approved: ['green', 'Refunded'],
  refused: ['red', 'Refused'],
};

export default function RefundStatus({ status }) {
  const [tone, label] = STATUSES[status];
  return <Badge tone={tone}>{label}</Badge>;
}
