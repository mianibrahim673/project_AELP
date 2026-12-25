import { useRef, useState } from 'react';
import Button from './Button.jsx';
import UploadMessage from './UploadMessage.jsx';

// A place to drop a file or browse for one. onFile gets the file. With multiple, the user can choose
// several files, and onFile gets them one by one.
// upload: the result of useUpload. types: the allowed content types or endings such as ".pdf". hint: what is allowed.
export default function DropArea({ text, hint, types, upload, disabled = false, multiple = false, onFile }) {
  const input = useRef(null);
  const [dragging, setDragging] = useState(false);
  const closed = disabled || upload.busy;

  function take(files) {
    if (!closed) files.slice(0, multiple ? files.length : 1).forEach((file) => onFile(file));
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
        take([...event.dataTransfer.files]);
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
        multiple={multiple}
        hidden
        onChange={(event) => {
          const files = [...event.target.files];
          event.target.value = '';
          take(files);
        }}
      />
      <UploadMessage state={upload} hint={hint} />
    </div>
  );
}
