import { FileText, Play } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Button from '../components/Button.jsx';
import Card from '../components/Card.jsx';
import DownloadLink from '../components/DownloadLink.jsx';
import LessonVideo from '../components/LessonVideo.jsx';
import LoadState from '../components/LoadState.jsx';
import StoredImage from '../components/StoredImage.jsx';
import TextArea from '../components/TextArea.jsx';
import { api, errorMessage } from '../lib/api.js';
import { dayText, durationText, fileSize, priceText } from '../lib/format.js';

const PAGE = '/admin/reviews';
const CHECKS = {
  course: ['Title and description are clear', 'Videos play correctly', 'No copied content'],
  information: ['Title and description are clear', 'It still fits the lessons', 'No copied content'],
};

// details: what a student reads about the course.
function Information({ title, details, children }) {
  return (
    <Card title={title}>
      <h3>{details.title}</h3>
      <p className="muted small">
        {details.category?.name ?? 'Deleted category'}, {details.level}
      </p>
      <p className="bio">{details.description}</p>
      <h3>Learning outcomes</h3>
      <ul className="needed-list">
        {details.outcomes.map((outcome) => (
          <li key={outcome}>{outcome}</li>
        ))}
      </ul>
      {children}
    </Card>
  );
}

function Content({ review }) {
  // The id of the lesson that plays, or null.
  const [playing, setPlaying] = useState(null);
  const base = `${PAGE}/${review.id}`;
  return (
    <Card title="Course content">
      {review.sections.map((section) => (
        <div key={section.id}>
          <h3 className="portfolio-title">{section.title}</h3>
          <ul className="status-list">
            {review.lessons
              .filter((lesson) => lesson.section === section.id)
              .map(({ id, title, video }) => (
                <li key={id}>
                  <span className="role-icon">
                    <Play size={20} aria-hidden="true" />
                  </span>
                  <div className="resource-name">
                    <strong>{title}</strong>
                    <span className="muted small table-note">
                      {video.duration === null ? 'Length not known' : durationText(video.duration)}
                    </span>
                    {playing === id && <LessonVideo path={`${base}/lessons/${id}/video`} video={video} />}
                  </div>
                  <Button
                    variant="text"
                    aria-label={`${playing === id ? 'Close' : 'Watch'} ${title}`}
                    onClick={() => setPlaying(playing === id ? null : id)}
                  >
                    {playing === id ? 'Close' : 'Watch'}
                  </Button>
                </li>
              ))}
          </ul>
        </div>
      ))}
      {review.resources.length > 0 && (
        <>
          <h3 className="portfolio-title">Files</h3>
          <ul className="status-list">
            {review.resources.map(({ id, title, name, size }) => (
              <li key={id}>
                <span className="role-icon">
                  <FileText size={20} aria-hidden="true" />
                </span>
                <div className="resource-name resource-file">
                  <strong>{title}</strong>
                  <span className="muted small table-note">
                    {name}, {fileSize(size)}
                  </span>
                </div>
                <DownloadLink path={`${base}/resources/${id}/file`} aria-label={`Download ${title}`}>
                  Download
                </DownloadLink>
              </li>
            ))}
          </ul>
        </>
      )}
    </Card>
  );
}

export default function AdminReview() {
  const { id } = useParams();
  const navigate = useNavigate();
  // null until loaded.
  const [review, setReview] = useState(null);
  const [message, setMessage] = useState('');
  const [checked, setChecked] = useState([]);
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setMessage('');
    setReview(null);
    setChecked([]);
    try {
      setReview((await api(`${PAGE}/${id}`)).review);
    } catch (error) {
      setMessage(errorMessage(error));
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  async function decide(action, body, notice) {
    setErrors({});
    setMessage('');
    setBusy(true);
    try {
      await api(`${PAGE}/${id}/${action}`, { method: 'POST', body: { ...body, version: review.version } });
      navigate(PAGE, { state: { notice } });
    } catch (error) {
      setErrors(error.fields ?? {});
      setMessage(errorMessage(error));
      setBusy(false);
    }
  }

  const back = (
    <p>
      <Link to={PAGE} className="text-link">
        Back to course reviews
      </Link>
    </p>
  );
  if (!review) {
    return (
      <>
        {back}
        <h1>Course review</h1>
        <LoadState message={message} onRetry={load} />
      </>
    );
  }

  const checks = CHECKS[review.kind];
  const isNew = review.kind === 'course';

  return (
    <>
      {back}
      <div className="page-header">
        <div>
          <h1>Course review</h1>
          <p className="muted">
            {review.title} by {review.instructor}
          </p>
        </div>
        <Button
          disabled={busy || checked.length < checks.length}
          aria-describedby="approve-hint"
          onClick={() => decide('approve', {}, `“${review.title}” is approved`)}
        >
          {isNew ? 'Approve course' : 'Approve changes'}
        </Button>
      </div>
      <p id="approve-hint" className="muted small">
        {checked.length < checks.length && 'You can approve after you have ticked everything in the checklist.'}
      </p>
      {message && (
        <p className="form-error" role="alert">
          {message}
        </p>
      )}

      <div className="side-layout">
        <div className="stack">
          {review.pendingEdit && <Information title="New information" details={review.pendingEdit} />}
          <Information title={isNew ? 'Course information' : 'What students see now'} details={review}>
            <p className="portfolio-title">
              Price: <strong>{priceText(review.price)}</strong>
              {isNew && `. Publish: ${review.publishOn ? dayText(review.publishOn) : 'right after the approval'}`}
            </p>
            {review.coverUrl && (
              <StoredImage
                className="cover course-cover"
                url={review.coverUrl}
                alt="Cover"
                fallback={<p className="form-error small">The cover is not on the server any more.</p>}
              />
            )}
          </Information>
          <Content review={review} />
        </div>
        <Card title="Checklist">
          {checks.map((check) => (
            <label key={check} className="checkbox">
              <input
                type="checkbox"
                checked={checked.includes(check)}
                onChange={({ target }) =>
                  setChecked((current) => (target.checked ? [...current, check] : current.filter((one) => one !== check)))
                }
              />
              {check}
            </label>
          ))}
          <form
            onSubmit={(event) => {
              event.preventDefault();
              decide('refuse', { reason }, `“${review.title}” is sent back to its instructor`);
            }}
          >
            <TextArea
              label="What must change?"
              name="reason"
              rows={4}
              required
              minLength={10}
              maxLength={1000}
              hint="The instructor reads this when you send it back."
              value={reason}
              error={errors.reason}
              onChange={(event) => setReason(event.target.value)}
            />
            <Button type="submit" variant="secondary" disabled={busy}>
              Send back
            </Button>
          </form>
        </Card>
      </div>
    </>
  );
}
