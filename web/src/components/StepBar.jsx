import { Link } from 'react-router-dom';

// steps: [{ label, ready, path }]. current: the index of the open step.
// base: the address before each path, or null when the other steps cannot be opened yet.
export default function StepBar({ label, steps, current, base = null }) {
  return (
    <ol className="step-bar" aria-label={label}>
      {steps.map((step, index) => {
        const isCurrent = index === current;
        let note = '';
        if (!step.ready) note = 'Coming soon';
        else if (!isCurrent && base === null) note = 'Save the draft first';
        return (
          <li key={step.label} aria-current={isCurrent ? 'step' : undefined}>
            <span className="step-number">{index + 1}</span>
            <span>
              {isCurrent || note ? step.label : <Link to={`${base}${step.path}`}>{step.label}</Link>}
              {note && <span className="muted small table-note">{note}</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
