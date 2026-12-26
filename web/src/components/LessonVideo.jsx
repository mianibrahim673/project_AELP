import { useState } from 'react';
import { fileState, fileUrl } from '../lib/api.js';
import { fileSize } from '../lib/format.js';

const PROBLEMS = {
  gone: 'This video is not on the server any more.',
  there: 'Your browser cannot play this video.',
  unknown: 'The video could not be loaded. Please reload the page.',
};
// What the instructor can do about it.
const HELP = {
  gone: ' Please upload it again.',
  there: ' Save it as MP4 with H.264 and upload it again.',
};

// Plays the video of a lesson. The server decides who may watch it.
// video: { name, size, uploadedAt } of the file, only for the people who manage it.
// title: the title of the lesson, for everyone else.
// canUpload: whether this user can replace the video.
// onEnded: called when the video has played to its end.
export default function LessonVideo({ path, video, title, canUpload = false, autoPlay = false, onEnded }) {
  // What went wrong, or null: see PROBLEMS.
  const [problem, setProblem] = useState(null);
  return (
    <div className="lesson-video">
      {/* The date makes the browser load a replaced video again. */}
      <video
        controls
        autoPlay={autoPlay}
        onEnded={onEnded}
        preload="metadata"
        aria-label={`Video ${title ?? video.name}`}
        src={video ? `${fileUrl(path)}?v=${encodeURIComponent(video.uploadedAt)}` : fileUrl(path)}
        onError={async () => setProblem(await fileState(fileUrl(path)))}
      />
      {problem && (
        <p className="form-error small" role="alert">
          {PROBLEMS[problem]}
          {canUpload && HELP[problem]}
        </p>
      )}
      {video && (
        <p className="muted small resource-file">
          {video.name}, {fileSize(video.size)}
        </p>
      )}
    </div>
  );
}
