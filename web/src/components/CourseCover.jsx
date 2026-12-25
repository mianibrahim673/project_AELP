import { useUpload } from '../lib/useUpload.js';
import Button from './Button.jsx';
import Card from './Card.jsx';
import DropArea from './DropArea.jsx';
import StoredImage from './StoredImage.jsx';

const TYPES = ['image/jpeg', 'image/png'];

// Adds, replaces and removes the cover of a course. Every change is saved at once.
// course: the saved course, or null when it is not saved yet.
// disabled: the course cannot be changed now. onChange gets the changed parts of the course.
export default function CourseCover({ course, disabled = false, onChange }) {
  const cover = useUpload({ types: TYPES, megabytes: 5, wrongType: 'Choose a JPG or PNG picture' });
  const path = `/instructor/courses/${course?.id}/cover`;

  async function send(file) {
    const result = await cover.upload(path, file, 'Cover saved');
    if (result) onChange(result);
  }

  async function remove() {
    const result = await cover.run(path, { method: 'DELETE' }, 'Cover removed');
    if (result) onChange(result);
  }

  return (
    <Card title="Cover image">
      {course?.coverUrl && (
        <StoredImage
          className="cover course-cover"
          url={course.coverUrl}
          alt="Cover"
          fallback={<p className="form-error small">The cover is not on the server any more. Please add it again.</p>}
        />
      )}
      <DropArea
        text={course?.coverUrl ? 'Drop a new image to replace it, or' : 'Drop an image or'}
        hint="JPG or PNG up to 5 MB. Best size: 1280 x 720. Other shapes are cropped."
        types={TYPES}
        upload={cover}
        disabled={!course || disabled}
        onFile={send}
      />
      {course?.coverUrl && (
        <Button variant="text" onClick={remove} disabled={cover.busy || disabled}>
          Remove cover
        </Button>
      )}
      <p className="muted small">
        {course ? 'The cover is saved as soon as you choose it.' : 'Save the draft first. Then you can add a cover.'}
      </p>
    </Card>
  );
}
