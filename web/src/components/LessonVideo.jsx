import { useState } from 'react';
import { fileUrl } from '../lib/api.js';
import { fileSize } from '../lib/format.js';

// Plays the video of a lesson. The server sends it only to the instructor of the course.
export default function LessonVideo({ path, video }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className="lesson-video">
      {/* The date makes the browser load a replaced video again. */}
      <video
        controls
        preload="metadata"
        aria-label={`Video ${video.name}`}
        src={`${fileUrl(path)}?v=${encodeURIComponent(video.uploadedAt)}`}
        onError={() => setFailed(true)}
      />
      {failed && (
        <p className="form-error small" role="alert">
          This video cannot be played here. Reload the page. If that does not help, save the video as MP4 with H.264
          and upload it again.
        </p>
      )}
      <p className="muted small resource-file">
        {video.name}, {fileSize(video.size)}
      </p>
    </div>
  );
}
