import { useState } from 'react';
import { fileState, fileUrl } from '../lib/api.js';
import { fileSize } from '../lib/format.js';

const PROBLEMS = {
  gone: 'This video is not on the server any more. Please upload it again.',
  there: 'Your browser cannot play this video. Save it as MP4 with H.264 and upload it again.',
  unknown: 'The video could not be loaded. Please reload the page.',
};

// Plays the video of a lesson. The server sends it only to the instructor of the course.
export default function LessonVideo({ path, video }) {
  // What went wrong, or null: see PROBLEMS.
  const [problem, setProblem] = useState(null);
  return (
    <div className="lesson-video">
      {/* The date makes the browser load a replaced video again. */}
      <video
        controls
        preload="metadata"
        aria-label={`Video ${video.name}`}
        src={`${fileUrl(path)}?v=${encodeURIComponent(video.uploadedAt)}`}
        onError={async () => setProblem(await fileState(fileUrl(path)))}
      />
      {problem && (
        <p className="form-error small" role="alert">
          {PROBLEMS[problem]}
        </p>
      )}
      <p className="muted small resource-file">
        {video.name}, {fileSize(video.size)}
      </p>
    </div>
  );
}
