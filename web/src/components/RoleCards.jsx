// roles: items from config/roles.js. selected: the chosen item.
export default function RoleCards({ legend, roles, selected, onSelect }) {
  return (
    <fieldset className="role-list">
      <legend className="muted">{legend}</legend>
      {roles.map((role) => (
        <label key={role.value} className="role-card">
          <span className="role-icon">
            <role.Icon size={20} aria-hidden="true" />
          </span>
          <span className="role-text">
            <strong>{role.label}</strong>
            <span className="muted">{role.summary}</span>
          </span>
          <input
            type="radio"
            name="role"
            value={role.value}
            checked={selected.value === role.value}
            onChange={() => onSelect(role)}
          />
        </label>
      ))}
    </fieldset>
  );
}
