import { ChevronDown, ChevronUp, GripVertical } from 'lucide-react';
import { useState } from 'react';
import { durationText } from '../lib/format.js';
import Badge from './Badge.jsx';
import Button from './Button.jsx';
import Card from './Card.jsx';

// The type of what is dragged, so a file or a text from somewhere else is ignored.
const DRAG_TYPE = 'application/x-lesson';

// The arrows up and down. An arrow without a place to go stays focusable, so a keyboard user does
// not lose the place. onMove gets -1 or 1.
function Arrows({ name, isFirst, isLast, onMove }) {
  const arrow = (label, Icon, step, closed) => (
    <Button
      variant="text"
      className="icon-button"
      aria-label={`Move ${name} ${label}`}
      aria-disabled={closed}
      onClick={(event) => {
        if (closed) return;
        const button = event.currentTarget;
        onMove(step);
        // The row moves in the page, and the browser forgets the focus then.
        requestAnimationFrame(() => button.focus());
      }}
    >
      <Icon size={18} aria-hidden="true" />
    </Button>
  );
  return (
    <>
      {arrow('up', ChevronUp, -1, isFirst)}
      {arrow('down', ChevronDown, 1, isLast)}
    </>
  );
}

// What is known about the video of a lesson. upload: its item in the upload queue, if any.
function VideoState({ lesson, upload }) {
  if (upload?.state === 'failed') {
    return (
      <p className="form-error small" role="alert">
        {upload.error}
      </p>
    );
  }
  if (upload) {
    // After the last byte the server still checks the video.
    const sending = upload.progress < 1 ? `Uploading, ${Math.floor(upload.progress * 100)}%` : 'Checking the video...';
    return (
      <>
        <p className="muted small">{upload.state === 'waiting' ? 'Waiting for the other upload' : sending}</p>
        {upload.state === 'sending' && (
          <progress value={upload.progress} max={1} aria-label={`Upload of ${lesson.title}`} />
        )}
      </>
    );
  }
  if (!lesson.video) return <p className="muted small">No video yet. Choose one in the lesson settings.</p>;
  const { name, duration } = lesson.video;
  return <p className="muted small">{duration === null ? name : `${name}, ${durationText(duration)}`}</p>;
}

// One section with its lessons.
export default function LessonSection({
  section,
  number,
  isLast,
  lessons,
  selected,
  uploadOf,
  isDraft,
  busy,
  onSelect,
  onRemove,
  onStop,
  onMove,
  onMoveSection,
  onRename,
  onRemoveSection,
  onAdd,
}) {
  // Where a dragged lesson would go: the id of the next lesson, null for the end, or undefined.
  const [place, setPlace] = useState(undefined);

  function dragOver(event) {
    if (!isDraft || !event.dataTransfer.types.includes(DRAG_TYPE)) return;
    event.preventDefault();
    const rows = [...event.currentTarget.querySelectorAll('[data-lesson]')];
    const next = rows.find((row) => {
      const { top, height } = row.getBoundingClientRect();
      return event.clientY < top + height / 2;
    });
    setPlace(next?.dataset.lesson ?? null);
  }

  function drop(event) {
    if (place === undefined) return;
    event.preventDefault();
    onMove(event.dataTransfer.getData(DRAG_TYPE), section, place);
    setPlace(undefined);
  }

  return (
    <div
      // Both are needed, or a lesson that is dropped right after it enters a row is lost.
      onDragEnter={dragOver}
      onDragOver={dragOver}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setPlace(undefined);
      }}
      onDrop={drop}
    >
      <Card>
        <div className="page-header">
          <h2>
            Section {number}: {section.title}
          </h2>
          {isDraft && (
            <div>
              <Arrows name={section.title} isFirst={number === 1} isLast={isLast} onMove={onMoveSection} />
              <Button variant="text" aria-label={`Rename ${section.title}`} disabled={busy} onClick={onRename}>
                Rename
              </Button>
              <Button variant="text" aria-label={`Remove ${section.title}`} disabled={busy} onClick={onRemoveSection}>
                Remove
              </Button>
            </div>
          )}
        </div>

        {lessons.length === 0 && <p className="muted">No lessons in this section yet.</p>}
        <ul className={`status-list resource-list ${place === null ? 'drop-end' : ''}`.trim()}>
          {lessons.map((lesson, index) => {
            const upload = uploadOf(lesson);
            return (
              <li
                key={lesson.id}
                data-lesson={lesson.id}
                className={place === lesson.id ? 'drop-before' : undefined}
                aria-current={lesson === selected ? 'true' : undefined}
              >
                {isDraft && (
                  // Only for the mouse. The arrows do the same for everyone else.
                  <span
                    className="drag-handle"
                    draggable
                    aria-hidden="true"
                    title="Drag to change the order"
                    onDragStart={(event) => {
                      event.dataTransfer.setData(DRAG_TYPE, lesson.id);
                      event.dataTransfer.effectAllowed = 'move';
                      event.dataTransfer.setDragImage(event.currentTarget.parentElement, 10, 10);
                    }}
                  >
                    <GripVertical size={18} />
                  </span>
                )}
                <div className="resource-name">
                  <strong>{lesson.title}</strong>
                  <VideoState lesson={lesson} upload={upload} />
                </div>
                {!upload && (lesson.video ? <Badge tone="green">Uploaded</Badge> : <Badge tone="gold">Needs a video</Badge>)}
                <div>
                  {upload && (
                    <Button variant="text" aria-label={`Stop the upload of ${lesson.title}`} onClick={() => onStop(upload)}>
                      {upload.state === 'failed' ? 'Dismiss' : 'Cancel'}
                    </Button>
                  )}
                  {isDraft && (
                    <Arrows
                      name={lesson.title}
                      isFirst={index === 0}
                      isLast={index === lessons.length - 1}
                      onMove={(step) =>
                        onMove(lesson.id, section, lessons[step < 0 ? index - 1 : index + 2]?.id ?? null)
                      }
                    />
                  )}
                  <Button variant="text" aria-label={`Settings of ${lesson.title}`} onClick={() => onSelect(lesson)}>
                    {isDraft ? 'Edit' : 'Details'}
                  </Button>
                  {isDraft && (
                    <Button
                      variant="text"
                      aria-label={`Remove ${lesson.title}`}
                      disabled={busy}
                      onClick={() => onRemove(lesson)}
                    >
                      Remove
                    </Button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
        {isDraft && (
          <Button variant="secondary" className="add-lesson" onClick={onAdd}>
            Add lesson
          </Button>
        )}
      </Card>
    </div>
  );
}
