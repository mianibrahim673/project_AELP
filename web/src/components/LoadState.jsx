import Button from './Button.jsx';

// What a page shows before its data is there. message: what went wrong, or empty while loading.
export default function LoadState({ message, onRetry }) {
  if (!message) {
    return (
      <p className="muted" role="status">
        Loading...
      </p>
    );
  }
  return (
    <>
      <p className="form-error" role="alert">
        {message}
      </p>
      <Button onClick={onRetry}>Try again</Button>
    </>
  );
}
