import { useEffect, useState } from 'react';
import { LEVELS, PRICE_FILTERS, RATING_FILTERS } from '../config/courses.js';
import { api } from '../lib/api.js';
import Button from './Button.jsx';
import Select from './Select.jsx';

const LEVEL_FILTERS = LEVELS.map((level) => ({ value: level, label: level }));

// items: [{ slug, name }]. all: the chip that chooses everything, with the slug it stands for.
function Chips({ label, items, all, chosen, onChoose }) {
  return (
    <div className="chips" role="group" aria-label={label}>
      {[all, ...items].map(({ slug, name }) => (
        <button key={slug} type="button" className="chip" aria-pressed={slug === chosen} onClick={() => onChoose(slug)}>
          {name}
        </button>
      ))}
    </div>
  );
}

// filters: { category, level, price, rating }, each empty when not chosen. category is a slug.
// onChange gets only what changed.
export default function CourseFilters({ filters, onChange }) {
  // null until loaded.
  const [categories, setCategories] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    api('/categories', { signal: controller.signal })
      .then((result) => setCategories(result.categories))
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, []);

  const list = categories ?? [];
  const chosen = list.find(({ slug }) => slug === filters.category);
  // The main category that is open: the chosen one, or the parent of the chosen subcategory.
  const main = chosen?.parent ? list.find(({ id }) => id === chosen.parent) : chosen;
  const children = main ? list.filter(({ parent }) => parent === main.id) : [];
  const chooseCategory = (category) => onChange({ category });
  const select = (name) => ({
    name,
    value: filters[name],
    onChange: (event) => onChange({ [name]: event.target.value }),
  });

  return (
    <>
      {failed && <p className="muted small">The categories could not be loaded. Reload the page to see them.</p>}
      {list.length > 0 && (
        <Chips
          label="Category"
          items={list.filter(({ parent }) => !parent)}
          all={{ slug: '', name: 'All' }}
          // A subcategory also marks its main category.
          chosen={main?.slug ?? filters.category}
          onChoose={chooseCategory}
        />
      )}
      {children.length > 0 && (
        <Chips
          label={`Subcategory of ${main.name}`}
          items={children}
          all={{ slug: main.slug, name: `All ${main.name}` }}
          chosen={chosen.slug}
          onChoose={chooseCategory}
        />
      )}
      <div className="filter-row">
        <Select label="Level" placeholder="Any level" options={LEVEL_FILTERS} {...select('level')} />
        <Select label="Price" placeholder="Any price" options={PRICE_FILTERS} {...select('price')} />
        <Select label="Rating" placeholder="Any rating" options={RATING_FILTERS} {...select('rating')} />
      </div>
      {Object.values(filters).some(Boolean) && (
        <Button variant="text" onClick={() => onChange({ category: '', level: '', price: '', rating: '' })}>
          Clear filters
        </Button>
      )}
    </>
  );
}
