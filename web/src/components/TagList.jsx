import { X } from 'lucide-react';

// tone: the same names as Badge. With onRemove, every tag gets a button that removes it.
export default function TagList({ tags, tone = 'blue', onRemove }) {
  return (
    <ul className="tag-list">
      {tags.map((tag) => (
        <li key={tag} className={`badge badge-${tone}`}>
          {tag}
          {onRemove && (
            <button type="button" aria-label={`Remove ${tag}`} onClick={() => onRemove(tag)}>
              <X size={14} aria-hidden="true" />
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}
