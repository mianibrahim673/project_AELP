// An on/off choice. onChange gets true or false.
export default function Switch({ label, checked, disabled = false, onChange }) {
  return (
    <label className="switch">
      {label}
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
      />
    </label>
  );
}
