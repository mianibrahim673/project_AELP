import { useRef, useState } from 'react';
import { fileUrl } from '../lib/api.js';
import { useUpload } from '../lib/useUpload.js';
import Button from './Button.jsx';
import Card from './Card.jsx';
import Select from './Select.jsx';
import UploadMessage from './UploadMessage.jsx';

const TYPES = ['application/pdf', 'image/jpeg'];

// Adds, replaces, opens and removes the private file of one qualification. Every change is saved
// at once. qualifications: only saved ones, because the server must know them first.
export default function ProofUpload({ qualifications, onChange }) {
  const input = useRef(null);
  const [chosenId, setChosenId] = useState('');
  const [dragging, setDragging] = useState(false);
  const proof = useUpload({ types: TYPES, megabytes: 5, wrongType: 'Choose a PDF or JPG file' });

  // The chosen one may have been removed since.
  const chosen = qualifications.find(({ id }) => id === chosenId) ?? qualifications[0];
  if (!chosen) {
    return (
      <Card title="Upload proof">
        <p className="muted">Add a qualification and save it first. Then you can add its certificate here.</p>
      </Card>
    );
  }

  const path = `/profile/instructor/qualifications/${chosen.id}/proof`;

  async function send(file) {
    if (!file || proof.busy) return;
    const result = await proof.upload(path, file, 'Proof saved');
    if (result) onChange(chosen.id, result.proof);
  }

  async function remove() {
    const result = await proof.run(path, { method: 'DELETE' }, 'Proof removed');
    if (result) onChange(chosen.id, result.proof);
  }

  return (
    <Card title="Upload proof">
      <Select
        label="Qualification"
        options={qualifications.map(({ id, title }) => ({ value: id, label: title }))}
        value={chosen.id}
        disabled={proof.busy}
        onChange={(event) => {
          setChosenId(event.target.value);
          proof.clear();
        }}
      />
      <div
        className={`drop-area ${dragging ? 'dragging' : ''}`.trim()}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          send(event.dataTransfer.files[0]);
        }}
      >
        <p>{chosen.proof ? 'Drop a new certificate to replace the old one' : 'Drop a certificate'}, or</p>
        <Button variant="secondary" disabled={proof.busy} onClick={() => input.current.click()}>
          {proof.busy ? 'Please wait...' : 'Browse'}
        </Button>
        <input
          ref={input}
          type="file"
          accept={TYPES.join(',')}
          hidden
          onChange={(event) => {
            const file = event.target.files[0];
            event.target.value = '';
            send(file);
          }}
        />
        <UploadMessage state={proof} hint="PDF or JPG up to 5 MB" />
      </div>
      {chosen.proof && (
        <div className="header-actions">
          <a className="button button-secondary" href={fileUrl(path)}>
            Download proof
          </a>
          <Button variant="text" onClick={remove} disabled={proof.busy}>
            Remove proof
          </Button>
        </div>
      )}
      <p className="muted small">Only you can open this file. Students do not see it.</p>
    </Card>
  );
}
