import Button from './Button.jsx';
import StoredImage from './StoredImage.jsx';
import TagList from './TagList.jsx';

// With onEdit: the freelancer's own list, with an Edit button on every project.
// Without it: what clients see, with all details.
export default function PortfolioGrid({ items, onEdit }) {
  return (
    <ul className="portfolio-grid">
      {items.map((item) => (
        <li key={item.id} className="card portfolio-item">
          <StoredImage
            className="cover"
            url={item.coverUrl}
            alt=""
            fallback={<div className="cover" aria-hidden="true" />}
          />
          <div className="portfolio-text">
            <strong>{item.title}</strong>
            {onEdit ? (
              <Button variant="text" aria-label={`Edit ${item.title}`} onClick={() => onEdit(item)}>
                Edit
              </Button>
            ) : (
              <>
                <p>{item.description}</p>
                {item.link && (
                  <p>
                    <a href={item.link} target="_blank" rel="noopener noreferrer nofollow">
                      Open project
                    </a>
                  </p>
                )}
                <TagList tags={item.skills} />
              </>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
