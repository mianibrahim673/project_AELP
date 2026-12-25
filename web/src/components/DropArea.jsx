import { useRef, useState } from 'react';
import Button from './Button.jsx';
import UploadMessage from './UploadMessage.jsx';

// A place to drop a file or browse for one. onFile gets the file.
// upload: the result of useUpload. types: the allowed content types. hint: what is allowed.
export default function DropArea({ text, hint, types, upload, disabled = false, onFile }) {
  const input = useRef(null);
  const [dragging, setDragging] = useState(false);
  const closed = disabled || upload.busy;

  function take(file) {
    if (file && !closed) onFile(file);
  }

  return (
    <div
      className={`drop-area ${dragging ? 'dragging' : ''}`.trim()}
      onDragOver={(event) => {
        event.preventDefault();
        setDragging(!closed);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(event) => {
        event.preventDefault();
        setDragging(false);
        take(event.dataTransfer.files[0]);
      }}
    >
      <p>{text}</p>
      <Button variant="secondary" disabled={closed} onClick={() => input.current.click()}>
        {upload.busy ? 'Please wait...' : 'Browse'}
      </Button>
      <input
        ref={input}
        type="file"
        accept={types.join(',')}
        hidden
        onChange={(event) => {
          const file = event.target.files[0];
          event.target.value = '';
          take(file);
        }}
      />
      <UploadMessage state={upload} hint={hint} />
    </div>
  );
}
