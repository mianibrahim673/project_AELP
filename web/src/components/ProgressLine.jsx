// "68%" of the lessons, as a bar and as a text. next: more text after the numbers.
export default function ProgressLine({ done, total, label, next = '' }) {
  return (
    <div className="progress-line">
      <progress max={Math.max(total, 1)} value={done} aria-label={label} />
      <span className="muted small">
        {done} of {total} lessons{next}
      </span>
    </div>
  );
}
