import { useState } from 'react';
import { useUpload } from '../lib/useUpload.js';
import Button from './Button.jsx';
import Card from './Card.jsx';
import DownloadLink from './DownloadLink.jsx';
import DropArea from './DropArea.jsx';
import Select from './Select.jsx';

const TYPES = ['application/pdf', 'image/jpeg'];

// Adds, replaces, opens and removes the private file of one qualification. Every change is saved
// at once. qualifications: only saved ones, because the server must know them first.
export default function ProofUpload({ qualifications, onChange }) {
  const [chosenId, setChosenId] = useState('');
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
      <DropArea
        text={chosen.proof ? 'Drop a new certificate to replace the old one, or' : 'Drop a certificate, or'}
        hint="PDF or JPG up to 5 MB"
        types={TYPES}
        upload={proof}
        onFile={send}
      />
      {chosen.proof && (
        <div className="header-actions">
          <DownloadLink key={path} variant="secondary" path={path} canUpload>
            Download proof
          </DownloadLink>
          <Button variant="text" onClick={remove} disabled={proof.busy}>
            Remove proof
          </Button>
        </div>
      )}
      <p className="muted small">Only you can open this file. Students do not see it.</p>
    </Card>
  );
}
