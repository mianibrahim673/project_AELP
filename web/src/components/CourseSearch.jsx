import { Search } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from './Button.jsx';

// Opens the list of courses with this search. base: the address of the list.
// isLarge: the search of the home page, with a button. Otherwise it is a small one for the header.
export default function CourseSearch({ base = '/courses', isLarge = false }) {
  const navigate = useNavigate();
  const [text, setText] = useState('');

  function search(event) {
    event.preventDefault();
    const q = text.trim();
    navigate(q ? `${base}?${new URLSearchParams({ q })}` : base);
    setText('');
  }

  return (
    <form role="search" className={`course-search ${isLarge ? 'course-search-large' : ''}`.trim()} onSubmit={search}>
      <Search size={18} aria-hidden="true" />
      <input
        type="search"
        className="control"
        aria-label="Search courses"
        placeholder={isLarge ? 'Search for a course' : 'Search courses'}
        maxLength={100}
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      {isLarge && <Button type="submit">Search</Button>}
    </form>
  );
}
