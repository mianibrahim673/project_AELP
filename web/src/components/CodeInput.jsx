const LENGTH = 6;

// One real input lies over six drawn boxes, so paste, autofill and screen readers work normally.
export default function CodeInput({ value, onChange }) {
  return (
    <div className="code-input">
      <input
        aria-label="6-digit code"
        inputMode="numeric"
        autoComplete="one-time-code"
        value={value}
        onChange={(event) => onChange(event.target.value.replace(/\D/g, '').slice(0, LENGTH))}
      />
      {Array.from({ length: LENGTH }, (_, index) => (
        <span key={index} aria-hidden="true" className={index < value.length ? 'filled' : ''}>
          {value[index]}
        </span>
      ))}
    </div>
  );
}
