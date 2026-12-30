// What a page shows when there is nothing yet. children: the button for the first step.
export default function EmptyState({ Icon, title, text, children }) {
  return (
    <div className="card empty-state">
      <span className="icon-tile icon-tile-blue">
        <Icon size={24} aria-hidden="true" />
      </span>
      <h2>{title}</h2>
      <p className="muted">{text}</p>
      {children}
    </div>
  );
}
