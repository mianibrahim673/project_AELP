import { FileText } from 'lucide-react';
import { fileSize } from '../lib/format.js';
import DownloadLink from './DownloadLink.jsx';
import OpenPdf from './OpenPdf.jsx';

// The files of a course for an enrolled student.
// path: the address of the course on the server. placeOf: gives the name of a section, or nothing
// when the list shows only one section.
export default function CourseFiles({ files, path, placeOf }) {
  return (
    <ul className="status-list">
      {files.map(({ id, title, type, size, section, allowDownload }) => (
        <li key={id}>
          <span className="role-icon">
            <FileText size={20} aria-hidden="true" />
          </span>
          <div className="resource-name">
            <strong>{title}</strong>
            <span className="muted small table-note">
              {[placeOf?.(section), type.toUpperCase(), fileSize(size)].filter(Boolean).join(', ')}
            </span>
          </div>
          {allowDownload ? (
            <div>
              {type === 'pdf' && (
                <OpenPdf path={`${path}/resources/${id}/view`} aria-label={`Open ${title}`}>
                  Open
                </OpenPdf>
              )}
              <DownloadLink path={`${path}/resources/${id}/file`} aria-label={`Download ${title}`}>
                Download
              </DownloadLink>
            </div>
          ) : (
            <span className="muted small">Your instructor turned the download off</span>
          )}
        </li>
      ))}
    </ul>
  );
}
