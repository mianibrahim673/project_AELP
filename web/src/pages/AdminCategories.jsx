import { useCallback, useEffect, useState } from 'react';
import Badge from '../components/Badge.jsx';
import Button from '../components/Button.jsx';
import Card from '../components/Card.jsx';
import CategoryForm from '../components/CategoryForm.jsx';
import { api, errorMessage } from '../lib/api.js';

// parent: the parent category, or undefined.
function Visibility({ category, parent }) {
  if (category.visible && parent?.visible !== false) return <Badge tone="green">Yes</Badge>;
  return (
    <>
      <Badge>Hidden</Badge>
      {category.visible && <span className="muted small table-note">Its parent is hidden</span>}
    </>
  );
}

function CategoryTable({ categories, onEdit }) {
  const byId = new Map(categories.map((category) => [category.id, category]));
  return (
    <div className="card table-card">
      <table className="table">
        <thead>
          <tr>
            <th scope="col">Category</th>
            <th scope="col">Courses</th>
            <th scope="col">Visible</th>
            <th scope="col" aria-label="Actions" />
          </tr>
        </thead>
        <tbody>
          {categories.map((category) => {
            const parent = byId.get(category.parent);
            return (
              <tr key={category.id}>
                <td>
                  <strong>{category.name}</strong>
                  {parent && <span className="muted small table-note">In {parent.name}</span>}
                </td>
                <td>{category.courses}</td>
                <td>
                  <Visibility category={category} parent={parent} />
                </td>
                <td className="table-action">
                  <Button variant="text" aria-label={`Edit ${category.name}`} onClick={() => onEdit(category)}>
                    Edit
                  </Button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default function AdminCategories() {
  // null until loaded.
  const [categories, setCategories] = useState(null);
  const [message, setMessage] = useState('');
  const [notice, setNotice] = useState('');
  // What the form shows. A new number gives it a new key, so it starts empty again.
  const [open, setOpen] = useState({ number: 0, category: null });

  const load = useCallback(async () => {
    setMessage('');
    try {
      setCategories((await api('/admin/categories')).categories);
    } catch (error) {
      setMessage(errorMessage(error));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function show(category) {
    setOpen(({ number }) => ({ number: number + 1, category }));
  }

  async function finish(text) {
    setNotice(text);
    show(null);
    await load();
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Course categories</h1>
          <p className="muted">Keep learning content organized.</p>
        </div>
      </div>
      {message && (
        <>
          <p className="form-error" role="alert">
            {message}
          </p>
          <p>
            <Button onClick={load}>Try again</Button>
          </p>
        </>
      )}
      <p className="form-success" role="status">
        {notice}
      </p>

      {categories ? (
        <div className="category-layout">
          {categories.length > 0 ? (
            <CategoryTable
              categories={categories}
              onEdit={(category) => {
                setNotice('');
                show(category);
              }}
            />
          ) : (
            <Card title="No categories yet">
              <p className="muted">Add the first one with the form, for example Development.</p>
            </Card>
          )}
          <CategoryForm
            key={open.number}
            category={open.category}
            categories={categories}
            onDone={finish}
            onCancel={() => show(null)}
          />
        </div>
      ) : (
        !message && (
          <p className="muted" role="status">
            Loading...
          </p>
        )
      )}
    </>
  );
}
