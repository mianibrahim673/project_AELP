// steps: [{ label, ready }]. current: the index of the open step.
export default function StepBar({ label, steps, current }) {
  return (
    <ol className="step-bar" aria-label={label}>
      {steps.map((step, index) => (
        <li key={step.label} aria-current={index === current ? 'step' : undefined}>
          <span className="step-number">{index + 1}</span>
          <span>
            {step.label}
            {!step.ready && <span className="muted small table-note">Coming soon</span>}
          </span>
        </li>
      ))}
    </ol>
  );
}
